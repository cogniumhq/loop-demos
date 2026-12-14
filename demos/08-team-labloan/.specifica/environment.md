# Environment

Where this runs: a small web app on Node with a single SQLite file. Secrets are references only; never write a value here.

## Environments

<!--block:env {"id":"env-local","kind":"dev"}-->
- local: a student's laptop, database in ./data.

<!--block:env {"id":"env-ci","kind":"ci"}-->
- ci: the checks every pull request runs (tests, then the Cognium scan).

<!--block:env {"id":"env-lab","kind":"run","promotes_from":"env-ci"}-->
- lab: the machine at the lab counter, deployed from the main branch.

## Build and test

<!--block:toolchain {"id":"tool-node","name":"node","version":"22"}-->
- node 22 (built-in test runner and node:sqlite).

<!--block:command {"id":"cmd-build","run":"npm ci","env":"env-ci"}-->
- Install.

<!--block:command {"id":"cmd-test","run":"npm test","env":"env-ci"}-->
- The test suite; every test name starts with the req or edge id it checks.

<!--block:command {"id":"cmd-scan","run":"cognium scan ./src --severity high","env":"env-ci"}-->
- Static analysis gate; nothing high or critical may ship.

## Config

<!--block:config {"id":"cfg-port","key":"PORT","public":true,"values":{"env-local":"3000","env-lab":"8080"}}-->
- The port the app listens on.

<!--block:config {"id":"cfg-db-path","key":"DB_PATH","public":true,"values":{"env-local":"./data/labloan.db","env-lab":"/var/lib/labloan/labloan.db"}}-->
- Where the SQLite file lives.

<!--block:config {"id":"cfg-max-days","key":"MAX_BOOKING_DAYS","public":true,"values":{"env-local":"7","env-lab":"7"}}-->
- The longest a single booking may last.

<!--block:config {"id":"cfg-lab-tz","key":"LAB_TZ","public":true,"values":{"env-local":"UTC","env-lab":"set at deploy"}}-->
- The lab's time zone (IANA name), used to show times (principles: stored in UTC, shown in the lab's time zone). Added by the coding agent: principles.md needs it and no key was listed.

## Secrets (references only)

<!--block:secret {"id":"sec-assistant-pin","key":"ASSISTANT_PIN","store":"lab-machine-env","envs":["env-lab"]}-->
- The PIN lab assistants type to use assistant actions.
