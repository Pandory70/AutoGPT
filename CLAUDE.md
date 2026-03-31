# CLAUDE.md — AutoGPT Codebase Guide

This file provides context for AI assistants (Claude Code and others) working on the AutoGPT monorepo.

---

## Repository Overview

AutoGPT is a monorepo containing multiple interconnected components for building, testing, and deploying AI agents. The top-level structure is:

```
AutoGPT/
├── autogpts/          # Agent implementations
│   ├── autogpt/       # Original AutoGPT agent (actively re-architected)
│   ├── forge/         # Forge SDK – template for building custom agents
│   └── evo.ninja/     # Top-ranked community agent (external reference)
├── benchmark/         # agbenchmark – agent evaluation framework
├── frontend/          # Flutter cross-platform UI (Web/Android/iOS/Desktop)
├── docs/              # MkDocs documentation site
├── arena/             # Community agent registry and competition submissions
├── cli.py             # Root CLI entry point (wrapped by ./run)
└── setup.sh           # System dependency installer
```

Each major component is an independent Python package or Flutter project managed with its own dependency file.

---

## Major Components

### 1. AutoGPT Agent (`autogpts/autogpt/`)

- **Package**: `agpt` v0.4.7 — managed with **Poetry** (`pyproject.toml`)
- **Python**: 3.10+
- **Entry points**: `autogpt` (CLI), `serve` (API server via Hypercorn/FastAPI)
- **Status**: Actively being re-architected; the `autogpt/core/` subpackage is the new modular design

Key internal modules:
```
autogpts/autogpt/autogpt/
├── core/              # Re-arch: modular, async-first design (WIP)
│   ├── ability/       # Agent capabilities/commands
│   ├── agent/         # Core agent loop
│   ├── configuration/ # Pydantic-based config system
│   ├── memory/        # Vector-based memory (in progress)
│   ├── planning/      # LLM interaction strategies
│   ├── plugin/        # Plugin loading
│   ├── resource/      # External service providers (LLM, embeddings)
│   ├── runner/        # Execution loop (CLI app and CLI web app)
│   └── workspace/     # Per-agent file workspaces
├── agents/            # Agent implementations (legacy style)
├── commands/          # Agent command definitions
├── llm/               # LLM client wrappers
├── memory/            # Memory backends (Redis, Pinecone, etc.)
├── plugins/           # Plugin system
├── config/            # App-level configuration
└── app/               # CLI and server application entry points
```

### 2. Forge SDK (`autogpts/forge/`)

- **Package**: `autogpt-forge` v0.1.0 — managed with **Poetry**
- Template for building Agent Protocol-compliant agents
- `forge/sdk/` contains reusable SDK utilities importable individually
- All tutorials at `autogpts/forge/tutorials/`

### 3. Benchmark (`benchmark/`)

- **Package**: `agbenchmark` v0.0.10 — managed with **Poetry**
- Works with any Agent Protocol-compliant agent
- Challenges organized under `agbenchmark/challenges/`:
  - `abilities/` — Agent capability tests
  - `alignment/` — Safety/alignment tests
  - `verticals/` — Domain-specific challenges
- Test markers: `interface`, `code`, `memory`, `iterate`, `adaptability`, `safety`, `content_gen`, `product_advisor`
- Async mode: auto (pytest-asyncio)

### 4. Frontend (`frontend/`)

- **Framework**: Flutter (Dart 3.x, Flutter 3.x)
- **Architecture**: MVVM with Provider state management
- **Platforms**: Web, Android, iOS, Windows, macOS, Linux
- Entry: `lib/main.dart`
- Structure: `lib/models/`, `lib/views/`, `lib/viewmodels/`, `lib/services/`, `lib/utils/`

### 5. Documentation (`docs/`)

- Built with **MkDocs + Material theme**
- Config: `docs/mkdocs.yml`
- Source: `docs/content/` (Markdown)
- Published at: https://docs.agpt.co

---

## Development Workflows

### Python Setup (AutoGPT Agent or Benchmark)

```bash
# Install Poetry if not present
curl -sSL https://install.python-poetry.org | python3 -

# Install dependencies (run inside autogpts/autogpt/ or benchmark/)
poetry install

# With optional extras (e.g., benchmark support in AutoGPT)
poetry install --extras benchmark

# Activate virtual environment
poetry shell
```

### Running AutoGPT (Legacy CLI)

```bash
cd autogpts/autogpt
poetry run autogpt --help

# Or using root CLI wrapper:
./run agent start autogpt
```

### Running AutoGPT Core (Re-arch)

```bash
cd autogpts/autogpt
poetry run cli make-settings   # Generate default_agent_settings.yaml
# Edit ~/auto-gpt/default_agent_settings.yml to set openai.credentials.api_key
poetry run cli run
```

### Running the Benchmark

```bash
cd benchmark
poetry install
poetry run agbenchmark start --help

# Or via root CLI:
./run benchmark start
```

### Flutter Frontend

```bash
cd frontend
flutter pub get
flutter run -d chrome         # Web
flutter run -d android        # Android
flutter build apk             # Build APK
```

### Root CLI (`./run`)

The `./run` wrapper delegates to `cli.py`:
```bash
./run agent      # Create, start, stop agents
./run benchmark  # Run benchmark against an agent
./run setup      # System setup
```

---

## Code Quality & Conventions

### Python Style

| Tool | Config | Rule |
|------|--------|------|
| **Black** | `pyproject.toml` `[tool.black]` | Line length: **88** chars, target Python 3.10 |
| **isort** | `pyproject.toml` `[tool.isort]` | Profile: `black`, trailing commas, parentheses |
| **Flake8** | `.flake8` | Max line length: **88** |
| **mypy** | `pyproject.toml` `[tool.mypy]` | Strict typed defs required; tests exempt |

Run formatting before committing:
```bash
black autogpt/ tests/
isort autogpt/ tests/
flake8 autogpt/ tests/
mypy autogpt/
```

### Pre-commit Hooks

The benchmark package uses pre-commit hooks (`.pre-commit-config.yaml`):
```bash
cd benchmark
pre-commit install
pre-commit run --all-files
```

### Type Annotations

- **All production code** must have complete type annotations (`disallow_untyped_defs = true`)
- **Test files** are exempt from typed defs (`disallow_untyped_defs = false`)
- Use `pydantic` models for structured data — all configs must be Pydantic models

### Pydantic Usage

- Prefer `pydantic.BaseModel` for all data classes and configuration
- Configuration objects must be serializable (supports saving/restoring agent state)
- Use `pydantic.Field` for defaults and descriptions

### Async Patterns

- The re-arch (`autogpt/core/`) is async-first
- Use `async def` for all I/O-bound operations
- Tests use `pytest-asyncio` with `asyncio_mode = "auto"` in benchmark

---

## Testing

### AutoGPT Agent Tests

```bash
cd autogpts/autogpt
poetry run pytest tests/unit/           # Unit tests
poetry run pytest tests/integration/   # Integration tests (require API keys)
poetry run pytest --cov=autogpt        # With coverage
```

Test fixtures use **VCR cassettes** for API mocking (stored as git submodule at `tests/Auto-GPT-test-cassettes`). If adding new integration tests, record cassettes with:
```bash
pytest --record-mode=new_episodes tests/integration/...
```

Markers requiring real API credentials:
- `@pytest.mark.requires_openai_api_key`
- `@pytest.mark.requires_huggingface_api_key`

### Benchmark Tests

```bash
cd benchmark
poetry run pytest agbenchmark/ -m "code"     # Run code challenges only
poetry run pytest agbenchmark/ -m "memory"   # Run memory challenges only
```

---

## Architecture Principles (Core Re-arch)

The new `autogpt/core/` follows these design principles:

1. **No global state** — all state passed explicitly or via dependency injection
2. **Pydantic-based configuration** — every subsystem has a typed, serializable config
3. **Abstract base classes** — abilities, resource providers, and memory backends have clear interfaces for extensibility
4. **Separation of library vs. application code** — `core/` is a library; `runner/` contains application-specific code
5. **Multi-agent ready** — designed to support multiple simultaneous agent instances per user
6. **Agent Protocol compliance** — REST API follows the Agent Protocol standard for interoperability

### Key Abstractions

| Abstraction | Location | Purpose |
|-------------|----------|---------|
| `Ability` | `core/ability/` | Agent capabilities (web search, file I/O, etc.) |
| `AgentConfiguration` | `core/configuration/` | Typed agent settings |
| `MemoryBackend` | `core/memory/` | Pluggable vector memory |
| `PlanningStrategy` | `core/planning/` | LLM prompt/response strategies |
| `ResourceProvider` | `core/resource/` | External service adapters (OpenAI, etc.) |
| `Workspace` | `core/workspace/` | Per-agent sandboxed file system |

---

## Docker & Deployment

### Docker Compose (Local Dev)

```bash
cd autogpts/autogpt
docker-compose up          # Start agent + dependencies
docker-compose up --build  # Rebuild image first
```

### Building Docker Image

```bash
cd autogpts/autogpt
docker build -t autogpt .
docker run -it --env-file .env autogpt
```

### Environment Variables

Copy `.env.template` to `.env` and set:
```
OPENAI_API_KEY=sk-...
# Other optional keys: PINECONE_API_KEY, REDIS_*, etc.
```

---

## CI/CD (GitHub Actions)

Workflows in `.github/workflows/`:

| Workflow | Trigger | Purpose |
|----------|---------|---------|
| `autogpt-ci.yml` | Push/PR | Python linting and unit tests |
| `autogpt-docker-ci.yml` | Push/PR | Docker image build validation |
| `autogpt-docker-release.yml` | Release tag | Publish Docker image |
| `benchmark-ci.yml` | Push/PR | Benchmark framework tests |
| `build-frontend.yml` | Push/PR | Flutter build validation |
| `benchmark_publish_package.yml` | Release | Publish agbenchmark to PyPI |
| `pr-label.yml` | PR open | Automatic label assignment |

---

## Key Files Reference

| File | Purpose |
|------|---------|
| `cli.py` | Root CLI (delegates to component CLIs) |
| `run` | Shell wrapper for `./cli.py` |
| `setup.sh` | System dependency setup script |
| `autogpts/autogpt/pyproject.toml` | AutoGPT Python package config |
| `autogpts/autogpt/.env.template` | Environment variable template |
| `benchmark/pyproject.toml` | agbenchmark package config |
| `frontend/pubspec.yaml` | Flutter dependency manifest |
| `docs/mkdocs.yml` | Documentation site config |

---

## Common Pitfalls

1. **VCR cassettes missing**: Integration tests will fail if the `Auto-GPT-test-cassettes` submodule is not initialized. Run `git submodule update --init --recursive`.

2. **Poetry environment mismatch**: Each component (`autogpts/autogpt/`, `benchmark/`, `autogpts/forge/`) has its own Poetry environment. Always `cd` into the right directory before running `poetry` commands.

3. **Pydantic v1 vs v2**: AutoGPT uses Pydantic v1 (`pydantic = "*"` resolves to latest v1 range pinned by OpenAI). The benchmark also uses `pydantic = "^1.10.9"`. Do not use Pydantic v2 syntax.

4. **Python version**: Minimum Python 3.10. Use walrus operator (`:=`), `match` statements, and union types (`X | Y`) freely; do not target 3.9 or below.

5. **Async in tests**: In the benchmark, `asyncio_mode = "auto"` means all `async def test_*` functions are automatically treated as coroutines — no `@pytest.mark.asyncio` decorator needed.

6. **mypy strict mode**: Production code under `autogpt/**/*.py` must satisfy `disallow_untyped_defs = true` and `disallow_untyped_calls = true`. Always add return types and parameter annotations.

---

## Contribution Guidelines (Summary)

- Avoid duplicate work — check open issues and PRs first
- Post ideas in Discord `#dev` channel before large changes
- Open a **draft PR** early when working on significant changes
- Keep PRs focused; avoid unrelated style cleanups or refactors
- All PRs must pass CI (linting, type checking, tests)
- Follow Black/isort/Flake8 formatting — CI will catch violations
- Full guidelines: https://github.com/Significant-Gravitas/Nexus/wiki/Contributing
