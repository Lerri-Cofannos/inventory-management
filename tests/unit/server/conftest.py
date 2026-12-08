import sys
from pathlib import Path

server_path = Path(__file__).resolve().parent.parent.parent.parent / "server"
if str(server_path) not in sys.path:
    sys.path.insert(0, str(server_path))
