# Arma index.html a partir de src/shell.html y los módulos de src/.
from pathlib import Path

SRC = Path(__file__).parent / 'src'
FILES = ['core.js', 'methods.js', 'circuit.js', 'natural.js', 'calculus.js', 'eqsolve.js',
         'ui_head.js', 'nui.js', 'ui_tail.js', 'graph.js', 'physics.js','lagrange.js', 'cpro.js', 'start.js']

shell = (SRC / 'shell.html').read_text()
app = '\n'.join((SRC / f).read_text() for f in FILES)
assert '/*APP*/' in shell
(Path(__file__).parent / 'index.html').write_text(shell.replace('/*APP*/', app))
