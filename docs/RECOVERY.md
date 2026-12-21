# Recovery

## Current checkpoint

- Git branch: `main`
- Baseline commit: `d0ddc03`
- Next milestone commit: recorded in repository history after tests and documentation are added.

## Restore locally

1. Extract the source archive, or clone the remote repository once one is configured.
2. Run `git log --oneline` to inspect checkpoints.
3. To restore the current committed state, run `git checkout main`.
4. To create a separate working branch, run `git switch -c feature/<name>`.

The Git bundle contains the complete local checkpoint history and can be imported using `git clone OMNIFREQ.bundle omnifreq`.

## Remote backup status

The dedicated GitHub remote is `https://github.com/lebowskism-beep/OmniFreq-`. The local Git bundle remains the independent recovery artifact. Verify both the remote branch and local bundle before risky native-service or driver work.


## Native hardware milestone

The active development branch feature/native-sdr-service adds the local SoapySDR bridge and replaces the simulator UI with a hardware-only receiver. The main branch remains the previous checkpoint until the new branch passes review and can be merged. Keep the branch and original main intact while testing.
