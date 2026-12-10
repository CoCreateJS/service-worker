## [3.0.2](https://github.com/CoCreateJS/service-worker/compare/v3.0.1...v3.0.2) (2026-12-10)


### Bug Fixes

* update CoCreate dependency ranges ([edf0fa6](https://github.com/CoCreateJS/service-worker/commit/edf0fa6ac915eeb5a68da7e7749193bb165955aa))

## [3.0.1](https://github.com/CoCreateJS/service-worker/compare/v3.0.0...v3.0.1) (2026-12-10)


### Bug Fixes

* **service-worker:** use canonical application worker path ([68adaa0](https://github.com/CoCreateJS/service-worker/commit/68adaa08b34c3b6c758bdf5af0cce2c5c4af55dd))
* update dependencies and release automation ([475a4a9](https://github.com/CoCreateJS/service-worker/commit/475a4a9be9cbf78dfc4a80c0b89b8d7e3d53e266))

# [3.0.0](https://github.com/CoCreateJS/service-worker/compare/v2.0.0...v3.0.0) (2026-12-04)


* feat!: use camelCase identity fields ([dbffb0d](https://github.com/CoCreateJS/service-worker/commit/dbffb0d85e1517aa18e7c7b3ce9ba3753f59b475))


### Bug Fixes

* align CRUD methods with DB namespace ([a9f11c8](https://github.com/CoCreateJS/service-worker/commit/a9f11c8d18e4d05cfd0df6d3f74673c99d555796))
* checkpoint CoCreateDB storage and module updates ([405e3c5](https://github.com/CoCreateJS/service-worker/commit/405e3c5a226f644781c20a77c24dd16b45c2bc10))
* skip service worker registration in frames and unsupported contexts ([21cfcd7](https://github.com/CoCreateJS/service-worker/commit/21cfcd75d4a7f9b823f135ec79a63d6b464b3cd8))
* standardize execute database payloads ([dc0c00d](https://github.com/CoCreateJS/service-worker/commit/dc0c00d48c0f9a9c693a71a9c67784f01dfd7a83))
* upgrade CoCreate dependencies to v2 ([b16deef](https://github.com/CoCreateJS/service-worker/commit/b16deefae48846c39be9a6688552929a42fc216f))


### Features

* **service-worker:** add shared client composition ([45c812d](https://github.com/CoCreateJS/service-worker/commit/45c812d53b34f1462a96d7ce4848d9003b78d992))
* **service-worker:** compose notification handlers ([dd6020c](https://github.com/CoCreateJS/service-worker/commit/dd6020c8abc4a5a3424c6fb1ce8781498a7411d2))


### BREAKING CHANGES

* Replace organization_id and user_id contracts with organizationId and userId.

# [2.0.0](https://github.com/CoCreateJS/service-worker/compare/v1.0.0...v2.0.0) (2026-11-02)


### chore

* complete package identity migration to v2 ([cc0a376](https://github.com/CoCreateJS/service-worker/commit/cc0a376b7e8c6316212f5fd108f84d716a9dc635))


### BREAKING CHANGES

* Consumers must use the renamed CoCreate package and CoCreateJS repository identity; the previous package and repository identities are no longer supported.

# 1.0.0 (2026-11-02)


### chore

* record package identity migration as breaking ([168a227](https://github.com/CoCreateJS/service-worker/commit/168a2276a9300166363ca5ec01d37ed8a6602df8))


### BREAKING CHANGES

* Consumers must install @cocreate/service-worker and use the renamed CoCreateJS repository identity; the previous package and repository identities are no longer supported.
