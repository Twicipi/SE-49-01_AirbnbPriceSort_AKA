package airbnb.model;

/**
 * Representasi satu baris listing Airbnb NYC yang sudah dibersihkan.
 */
public record Listing(
        int id,
        String name,
        String neighbourhoodGroup,
        String neighbourhood,
        String roomType,
        int price
) {
}
