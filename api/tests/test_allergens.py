import pytest

from api.allergens import split_allergens


@pytest.mark.parametrize(
    ("typed", "tracked", "unverified"),
    [
        ("peanut", ["peanut"], []),
        ("Peanuts", ["peanut"], []),
        ("groundnut", ["peanut"], []),
        ("Tree Nuts", ["tree_nut"], []),
        ("tree-nut", ["tree_nut"], []),
        ("milk", ["dairy"], []),
        ("eggs", ["egg"], []),
        ("prawns", ["shellfish"], []),
        # Unclear words cover everything they could mean.
        ("nuts", ["peanut", "tree_nut"], []),
        ("seafood", ["shellfish"], ["fish"]),
        # Not in the dataset: reported as unverified, never dropped.
        ("fish", [], ["fish"]),
        ("citrus", [], ["citrus"]),
        ("  ", [], []),
        # Phrases: known words inside them still count.
        ("peanut butter", ["dairy", "peanut"], []),
        ("shell fish", ["shellfish"], []),
        ("peanut and sesame", ["peanut"], ["peanut_and_sesame"]),
    ],
)
def test_typed_allergies(typed, tracked, unverified):
    assert split_allergens([typed]) == (tracked, unverified)


def test_repeats_are_merged():
    assert split_allergens(["peanut", "groundnuts", "fish", "Fish"]) == (["peanut"], ["fish"])
