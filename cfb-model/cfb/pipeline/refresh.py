"""One-command data refresh: pull raw CFBD payloads, rebuild processed tables.

Usage (from cfb-model/):
    python3 -m cfb.pipeline.refresh              # full pull + build
    python3 -m cfb.pipeline.refresh --skip-pull  # rebuild from existing raw files
"""
import argparse

from cfb.pipeline import build, pull


def main() -> None:
    parser = argparse.ArgumentParser(description="Refresh the CFBD dataset")
    parser.add_argument("--skip-pull", action="store_true",
                        help="rebuild processed tables from existing raw files")
    parser.add_argument("--quiet", action="store_true")
    args = parser.parse_args()

    if not args.skip_pull:
        print("Pulling raw CFBD data...")
        pull.pull_all(quiet=args.quiet)
    print("Building processed tables...")
    build.build_all(quiet=args.quiet)
    print("Refresh complete.")


if __name__ == "__main__":
    main()
