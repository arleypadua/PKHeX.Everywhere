using AwesomeAssertions;

namespace PKHeX.Facade.Tests;

public class PokedexSpeciesTests
{
    [Theory]
    [InlineData(SaveFilePath.Yellow)]
    [InlineData(SaveFilePath.Crystal)]
    [InlineData(SaveFilePath.Emerald)]
    [InlineData(SaveFilePath.FireRed)]
    [InlineData(SaveFilePath.HgSs)]
    [InlineData(SaveFilePath.LetsGoPikachu)]
    public void ListsTheSpeciesPKHeXCounts(string saveFile)
    {
        var game = SaveFilePath.Load(saveFile);
        var save = game.SaveFile;
        var pokedex = game.Pokedex!;

        pokedex.Seen.Should().HaveCount(save.SeenCount).And.OnlyContain(id => save.GetSeen((ushort)id));
        pokedex.Caught.Should().HaveCount(save.CaughtCount).And.OnlyContain(id => save.GetCaught((ushort)id));
    }
}
