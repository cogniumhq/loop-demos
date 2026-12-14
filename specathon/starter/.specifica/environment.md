# Environment

Where this runs: a web app on Node 22. Secrets are references only; never write a value here.

## Environments

<!--block:env {"id":"env-local","kind":"dev"}-->
- local: a team member's laptop.

<!--block:env {"id":"env-ci","kind":"ci"}-->
- ci: the checks every pull request runs (tests, trace, then the Cognium scan).

## Build and test

<!--block:toolchain {"id":"tool-node","name":"node","version":"22"}-->
- node 22 (built-in test runner).

<!--block:command {"id":"cmd-build","run":"npm ci","env":"env-ci"}-->
- Install.

<!--block:command {"id":"cmd-test","run":"npm test","env":"env-ci"}-->
- The test suite; every test name starts with the req or edge id it checks.

<!--block:command {"id":"cmd-scan","run":"cognium scan . --severity high","env":"env-ci"}-->
- Static analysis gate; nothing high or critical may ship.

## Config

<!--block:config {"id":"cfg-port","key":"PORT","public":true,"values":{"env-local":"3000"}}-->
- The port the app listens on.
