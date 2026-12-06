using PKHeX.Core;

namespace PKHeX.Facade;

public record PokedexSpecies(IReadOnlyList<int> Seen, IReadOnlyList<int> Caught)
{
    internal static PokedexSpecies? Of(SaveFile save)
    {
        if (!save.HasPokeDex) return null;

        var species = Enumerable.Range(1, save.MaxSpeciesID).Select(id => (ushort)id).ToArray();
        return new PokedexSpecies(
            species.Where(save.GetSeen).Select(id => (int)id).ToArray(),
            species.Where(save.GetCaught).Select(id => (int)id).ToArray());
    }
}
