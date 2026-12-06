using PKHeX.Facade;

namespace PKHeX.Everywhere.Engine.Dtos;

/// <summary>
/// The species a save's Pokédex has registered, returned by <c>game.pokedex</c>.
/// </summary>
/// <param name="Seen">National Pokédex numbers of the species the Pokédex has seen, caught ones included.</param>
/// <param name="Caught">National Pokédex numbers of the species the Pokédex has caught.</param>
public record GamePokedex(int[] Seen, int[] Caught);

public static class PokedexMapping
{
    public static GamePokedex ToDto(this PokedexSpecies pokedex) => new(pokedex.Seen.ToArray(), pokedex.Caught.ToArray());
}
