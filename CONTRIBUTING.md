# Contributing

Thanks for taking the time to improve UPI Guard.

1. Open an issue describing the bug or idea first.
2. Fork the repository and create a branch from `main`.
3. Run the checks before you push:
   - Back end: `cd backend && pip install -r requirements-dev.txt && pytest`
   - Front end: `cd frontend && npm ci && npm run build`
4. Open a pull request that explains what changed and why. Keep it small and focused.

The trained model in `backend/model/` is kept unchanged; if you retrain it, include the notebook and the new metrics.

## Reporting security problems

Please follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
