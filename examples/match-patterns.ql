set marks = 86;
match (marks) {
  case 90..100 { emit("A Grade"); }
  case 75..89 { emit("B Grade"); }
  case 50..74 { emit("C Grade"); }
  default { emit("Fail"); }
}

set code = 2;
match (code) {
  case 1 | 2 | 3 { emit("Known"); }
  case x when (x > 10) { emit("Large"); }
  case _ { emit("Other"); }
}
