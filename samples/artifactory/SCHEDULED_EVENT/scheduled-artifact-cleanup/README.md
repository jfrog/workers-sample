Scheduled Artifact Cleanup Worker
=================================

This worker code runs on a schedule and deletes all artifacts that have not been downloaded for the past *n time units*,
which is by default 1 month. It is the scheduled version of the [artifact-cleanup](https://github.com/jfrog/workers-sample/tree/main/samples/artifactory/GENERIC_EVENT/artifact-cleanup) generic worker.

**Note:**

If you're trying to clean Docker images, this worker may lead to unexpectedly partial or broken cleans. It is recommended to instead use the [cleanDockerImages](https://github.com/jfrog/workers-sample/tree/main/samples/artifactory/GENERIC_EVENT/clean-docker-images) worker for this purpose.

Schedule
--------

The schedule is set in `manifest.json` under `filterCriteria.schedule`. The default runs every day at 02:00 UTC:

```json
"filterCriteria": {
    "schedule": {
        "cron": "0 2 * * *",
        "timezone": "UTC"
    }
}
```

The cron expression has 5 fields (minute, hour, day of month, month, day of week). You can also change it with:

```shell
jf worker edit-schedule --cron "0 3 * * 0" --timezone "Europe/Paris"
```

Configuration
-------------

A scheduled event only carries a `triggerID`, so the cleanup options are read from the worker **properties**
declared in `manifest.json` (`context.properties.get(...)` in `worker.ts`):

| Property                   | Default | Description                                                                                                     |
|----------------------------|---------|-----------------------------------------------------------------------------------------------------------------|
| `repos`                    |         | Comma-separated list of repositories to clean. Required.                                                         |
| `timeUnit`                 | `month` | The unit of the time interval. *year*, *month*, *day*, *hour* or *minute* are allowed values.                    |
| `timeInterval`             | `1`     | The time interval to look back before deleting an artifact.                                                     |
| `dryRun`                   | `true`  | Artifacts are only listed in the logs, not deleted. Set it to `false` to delete them.                           |
| `disablePropertiesSupport` | `false` | Disable the support of Artifactory Properties (see below *Artifactory Properties support* section).              |
| `limit`                    | `100`   | The maximum number of artifacts to delete during each run.                                                      |
| `concurrency`              | `10`    | The number of artifacts to delete in parallel (can impact performances).                                        |

Unlike the generic worker, `dryRun` defaults to `true`: check the logs of a first run before setting it to `false`.

Artifactory Properties support
------------------------------

Some Artifactory [Properties](https://www.jfrog.com/confluence/display/RTF/Properties) are supported if defined on *artifacts* or *folders*:

- `cleanup.skip`: Skip the artifact deletion if property defined on artifact's path ; artifact itself or in a parent folder(s).

Deploying
---------

- Set the `repos` property (and any other option) in `manifest.json`.
- Set `enabled` to `true` in `manifest.json`, the sample is disabled by default.
- Deploy the worker:

```shell
jf worker deploy
```

To try the code from this directory without waiting for the schedule (keep `dryRun` to `true`):

```shell
jf worker test-run '{"triggerID": "manual"}'
```
