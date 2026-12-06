using System.Collections.Frozen;
using System.Collections.Immutable;
﻿using PKHeX.Core;
using PKHeX.Facade.Abstractions;
using PKHeX.Facade.Events;
using PKHeX.Facade.Pokemons;
using PKHeX.Facade.Repositories;

namespace PKHeX.Facade;

public class Game
{
    public readonly SaveFile SaveFile;

    private static readonly FrozenSet<Capability> AllCapabilities = Enum.GetValues<Capability>().ToFrozenSet();

    public Game(SaveFile saveFile, ISaveFormat? format = null)
    {
        SaveFile = saveFile;
        Format = format is null ? null : new SaveFormatDescription(format.Id, format.Name, format.BaseGame);
        EventLabels = format?.EventLabels;
        Capabilities = format?.Capabilities ?? AllCapabilities;
        GameData = format?.GameData(saveFile) ?? new PKHeXGameData(saveFile);
        SpeciesRepository = new SpeciesRepository(this);
        PokemonRepository = new PokemonRepository(this);
        LocationRepository = new LocationRepository(this);
        ItemRepository = new ItemRepository(GameData);
        Options = new GameOptions(GameData);

        Trainer = new Trainer(this);
        BattlePoints = BattlePoints.GetInstance(saveFile);
        Teams = Teams.Of(this);
        MysteryGifts = MysteryGiftAlbum.Of(this);
        _events = new Lazy<GameEvents?>(() => Supports(Capability.Events) ? GameEvents.For(this) : null);
    }

    public SaveFormatDescription? Format { get; }

    internal MemoryCardFile? CardFile { get; private init; }

    /// <summary>The Save format's own event names, when it renumbers what its base game stores.</summary>
    internal Abstractions.EventLabels? EventLabels { get; }

    public IReadOnlySet<Capability> Capabilities { get; }

    public IGameDataSource GameData { get; }

    public bool Supports(Capability capability) => Capabilities.Contains(capability);

    public void Require(Capability capability)
    {
        if (!Supports(capability)) throw new CapabilityNotSupportedException(capability);
    }

    private readonly Lazy<GameEvents?> _events;

    public SpeciesRepository SpeciesRepository { get; }
    public PokemonRepository PokemonRepository { get; }
    public LocationRepository LocationRepository { get; }
    public ItemRepository ItemRepository { get; }
    public GameOptions Options { get; }
    public Trainer Trainer { get; }
    public BattlePoints BattlePoints { get; }

    public Teams? Teams { get; }
    public MysteryGiftAlbum? MysteryGifts { get; }
    public GameEvents? Events => _events.Value;
    public Progress Progress => Progress.Of(SaveFile);
    public PokedexSpecies? Pokedex => PokedexSpecies.Of(SaveFile);
    public Badges? Badges => Badges.Of(SaveFile);

    public GameVersionDefinition SaveVersion => GameVersionRepository.Instance.Get(SaveFile.Version);

    /**
     * Sometimes it is not really possible to pinpoint which version a save file is
     * This will give a guess approximation on which actual version the game relates to
     *
     * If the save file yields an actual game version, it will be returned instead of an approximation.
     */
    public GameVersionDefinition GameVersionApproximation => ApproximationOf(SaveFile);

    private static GameVersionDefinition ApproximationOf(SaveFile saveFile)
    {
        var keepStoredVersion = saveFile is SAV_STADIUM or SAV3Colosseum or SAV3XD or SAV3RSBox
            || saveFile.Version.IsValidSavedVersion();

        return keepStoredVersion
            ? GameVersionRepository.Instance.Get(saveFile.Version)
            : GameVersionRepository.Instance.FindFirstOfPair(saveFile.Version)
              ?? GameVersionRepository.Instance.Get(saveFile.Context.GetSingleGameVersion());
    }

    public EntityContext Generation => SaveFile.Context;

    public IImmutableList<GameVersionDefinition> AvailableVersions =>
        GameVersionRepository.Instance.GetAvailableFor(Generation, SaveVersion.Version);

    public bool IsAwareOf(Species species, byte form = 0) =>
        SaveFile.Personal.IsPresentInGame((ushort)species, form);

    public bool IsAwareOf(Pokemon pokemon) =>
        IsAwareOf(pokemon.Species, pokemon.Pkm.Form);

    public byte[] ToByteArray()
    {
        // make sure pending changes make its way to the bytes of the save
        Trainer.Commit();

        if (SaveFile is IStorageCleanup storage && storage.FixStoragePreWrite()) Trainer.PokemonBox.Reload();

        var bytes = SaveFile.Write(
            setting: SaveFile.Metadata.GetSuggestedFlags(Path.GetExtension(SaveFile.Metadata.FileName))
        ).ToArray();
        return CardFile?.Write(bytes) ?? bytes;
    }

    public static Game LoadFrom(string path) => LoadFrom(() =>
    {
        var bytes = File.ReadAllBytes(path);
        return MemoryCards.Detect(bytes) ?? SaveFormats.Detect(bytes) ?? FromPKHeXDetection(SaveUtil.GetSaveFile(path));
    }, path);

    public static Game LoadFrom(byte[] bytes, string? path = null, ISaveFormat? format = null) =>
        LoadFrom(() => format switch
        {
            null => MemoryCards.Detect(bytes) ?? SaveFormats.Detect(bytes) ?? FromPKHeXDetection(SaveUtil.GetSaveFile(bytes, path)),
            SaveFormats.PKHeXFormat => MemoryCards.Detect(bytes) ?? FromPKHeX(SaveUtil.GetSaveFile(bytes, path)),
            MemoryCardFormat card => card.LoadGame(bytes),
            _ => new Game(format.Load(bytes), format),
        }, path);

    private static Game? FromPKHeXDetection(SaveFile? saveFile) =>
        saveFile is SAV3 gen3 && Gen3Limits.AreExceededBy(gen3)
            ? throw new FormatChoiceRequiredException([], ApproximationOf(gen3).Name)
            : FromPKHeX(saveFile);

    // Detection only names the game for the player, so a save PKHeX throws on reading names none.
    internal static string? PKHeXGameName(byte[] data)
    {
        try
        {
            return SaveUtil.GetSaveFile(data) is { } saveFile ? ApproximationOf(saveFile).Name : null;
        }
        catch (Exception)
        {
            return null;
        }
    }

    // Colosseum and XD create their file on first boot, before a story is saved to it, and PKHeX reads its empty slots as garbage.
    internal static Game? FromPKHeX(SaveFile? saveFile, MemoryCardFile? card = null) => saveFile switch
    {
        null => null,
        SAV3Colosseum or SAV3XD when !saveFile.ChecksumsValid => throw new GameNotLoadedException(),
        _ => new Game(saveFile) { CardFile = card },
    };

    /**
     * A save format is picked by file size before anything is parsed, so a file that merely matches a
     * known size is decoded as if it were the real thing. Its contents then fail in whatever way the
     * garbage happens to break first - an unknown species id out of a repository, an offset past the
     * end of a buffer, and so on.
     *
     * All of those mean the same thing to a caller: this file is not a save we can load. Reporting them
     * as GameNotLoadedException gives callers one failure to handle, and keeps the original cause as
     * the inner exception so a real decoding bug is still diagnosable.
     */
    private static Game LoadFrom(Func<Game?> load, string? path)
    {
        try
        {
            return load() ?? throw new GameNotLoadedException(path);
        }
        catch (Exception e) when (e is not (
            GameNotLoadedException or FormatChoiceRequiredException or IOException or UnauthorizedAccessException or OutOfMemoryException))
        {
            throw new GameNotLoadedException(path, e);
        }
    }

    public static Game EmptyOf(
        GameVersionDefinition version,
        string? trainerName = null)
    {
        // PKHeX writes a Gen 2 name one character past the game's limit and overflows, so the Trainer cuts it first.
        var game = new Game(StadiumSaves.Blank(version.Version) ?? GameCubeSaves.Blank(version.Version) ?? BeefSaves.Sealed(BlankSaveFile.Get(version.Version)));
        game.Trainer.Name = trainerName ?? "PKHeXWeb";
        return game;
    }

    /// <returns>An empty save in the format, or null when the format can't make one.</returns>
    public static Game? EmptyOf(ISaveFormat format) => format.Blank() is { } save ? new Game(save, format) : null;
}

public class GameNotLoadedException(string? path = null, Exception? innerException = null)
    : Exception($"The file {path ?? "N/A"} did not load into a save file.", innerException);