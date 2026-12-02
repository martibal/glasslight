import random, itertools
R, K, N = 3, 3, 3          # rows, faces, face width -> cylinder 3 x 9
C = K * N
def nb4(r, c, wrap=True):
    out = []
    for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)):
        rr, cc = r+dr, c+dc
        if not (0 <= rr < R): continue
        if wrap: cc %= C
        elif not (0 <= cc < C): continue
        out.append((rr, cc))
    return out
def nb8(r, c, wrap=True):
    out = []
    for dr in (-1,0,1):
        for dc in (-1,0,1):
            if dr == dc == 0: continue
            rr, cc = r+dr, c+dc
            if not (0 <= rr < R): continue
            if wrap: cc %= C
            elif not (0 <= cc < C): continue
            out.append((rr, cc))
    return out
def show(grid_fn):
    lines = []
    for r in range(R):
        row = ''
        for c in range(C):
            if c and c % N == 0: row += ' |'
            row += ' ' + grid_fn(r, c)
        lines.append(row)
    return '\n'.join(lines)
