from main import parse_command

IDS = [1, 2, 3, 4]
KINDS = {1: "drone", 2: "drone", 3: "ground", 4: "ground"}


def parse(text):
    return parse_command(text, IDS, KINDS)


def test_goto_named_place():
    r = parse("send drones 1 and 2 to north ridge")
    assert r["action"] == "goto"
    assert r["ids"] == [1, 2]
    assert r["target"]["name"] == "north ridge"


def test_all_drones():
    assert parse("all drones go to depot")["ids"] == [1, 2]


def test_all_ground_units():
    assert parse("all ground units go to depot")["ids"] == [3, 4]


def test_hold_all():
    r = parse("hold all")
    assert r["action"] == "hold"
    assert r["ids"] == IDS


def test_return_single_vehicle():
    r = parse("return drone 3 to base")
    assert r["action"] == "return"
    assert r["ids"] == [3]


def test_unknown_vehicle():
    assert "error" in parse("send drone 9 to depot")


def test_unknown_destination():
    assert "error" in parse("send drone 1 to the moon")


def test_all_is_matched_as_a_whole_word():
    assert parse("send drone 1 to small depot")["ids"] == [1]
