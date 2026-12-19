set total = 0;
for (set i = 1; i <= 5; i = i + 1) {
  if (i == 3) { continue; }
  total = total + i;
}
emit(total);

set grid = 0;
for (set row = 1; row <= 2; row = row + 1) {
  for (set col = 1; col <= 3; col = col + 1) {
    grid = grid + row * col;
  }
}
emit(grid);

set count = 0;
repeat {
  count = count + 1;
} until (count >= 4);
emit(count);
