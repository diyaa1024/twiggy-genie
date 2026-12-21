"""Delivery areas a user can pick. Coordinates are approximate area centres.

A preset list avoids a paid geocoding service. The first area in each city is the
city centre, which /api/eval/token uses as the address.
"""

LOCALITIES: dict[str, dict[str, tuple[float, float]]] = {
    "Bengaluru": {
        "City Centre": (12.9716, 77.5946),
        "Indiranagar": (12.9784, 77.6408),
        "Koramangala": (12.9352, 77.6245),
        "Malleshwaram": (13.0031, 77.5643),
    },
    "Mumbai": {
        "City Centre": (19.0760, 72.8777),
        "Bandra West": (19.0596, 72.8295),
        "Andheri East": (19.1136, 72.8697),
        "Powai": (19.1176, 72.9060),
    },
    "Delhi": {
        "City Centre": (28.6139, 77.2090),
        "Connaught Place": (28.6315, 77.2167),
        "Karol Bagh": (28.6514, 77.1907),
        "Lajpat Nagar": (28.5677, 77.2433),
    },
    "Hyderabad": {
        "City Centre": (17.3850, 78.4867),
        "Banjara Hills": (17.4126, 78.4392),
        "Begumpet": (17.4447, 78.4664),
        "Secunderabad": (17.4399, 78.4983),
    },
    "Chennai": {
        "City Centre": (13.0827, 80.2707),
        "T Nagar": (13.0418, 80.2341),
        "Anna Nagar": (13.0850, 80.2101),
        "Mylapore": (13.0368, 80.2676),
    },
    "Pune": {
        "City Centre": (18.5204, 73.8567),
        "Koregaon Park": (18.5362, 73.8940),
        "Shivajinagar": (18.5308, 73.8475),
        "Viman Nagar": (18.5679, 73.9143),
    },
}


def find_coordinates(city: str, locality: str) -> tuple[float, float] | None:
    return LOCALITIES.get(city, {}).get(locality)


def find_city(typed: str) -> str | None:
    """Our spelling of a city, ignoring case and outer spaces."""
    return next((city for city in LOCALITIES if city.lower() == typed.strip().lower()), None)


def city_centre(city: str) -> tuple[str, tuple[float, float]]:
    return next(iter(LOCALITIES[city].items()))
