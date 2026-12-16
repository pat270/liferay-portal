/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {expect, mergeTests} from '@playwright/test';

import {dataApiHelpersTest} from '../../../fixtures/dataApiHelpersTest';
import {featureFlagsTest} from '../../../fixtures/featureFlagsTest';
import {loginTest} from '../../../fixtures/loginTest';
import getRandomString from '../../../utils/getRandomString';

const test = mergeTests(
	dataApiHelpersTest,
	featureFlagsTest({
		'LPD-114063': {enabled: true},
	}),
	loginTest()
);

const OBJECT_ENTRY_FOLDER_CLASS_NAME =
	'com.liferay.object.model.ObjectEntryFolder';

test(
	'Folder permissions tell whether they match the defaults',
	{tag: '@LPD-116795'},
	async ({apiHelpers, page}) => {
		const space = await apiHelpers.headlessAssetLibrary.createSpace();

		const parentObjectEntryFolder =
			await apiHelpers.objectFolder.createObjectEntryFolder({
				parentObjectEntryFolderExternalReferenceCode: 'L_CONTENTS',
				scopeKey: space.name,
				title: getRandomString(),
			});

		const objectEntryFolder =
			await apiHelpers.objectFolder.createObjectEntryFolder({
				parentObjectEntryFolderExternalReferenceCode:
					parentObjectEntryFolder.externalReferenceCode,
				scopeKey: space.name,
				title: getRandomString(),
			});

		const permissionsURL = `/web/cms/permissions?className=${OBJECT_ENTRY_FOLDER_CLASS_NAME}&classPK=${objectEntryFolder.id}`;

		await test.step('A new folder matches the defaults of its parent', async () => {
			await page.goto(permissionsURL);

			await expect(
				page.getByText(
					'These permissions are only applied to this folder and match the defaults.'
				)
			).toBeVisible();
			await expect(
				page.getByText(
					`This folder got its permissions from the folder ${parentObjectEntryFolder.title} when it was created, moved, or last applied. Changes to the parent do not affect it.`
				)
			).toBeVisible();
		});

		await test.step('A changed permission differs from the defaults', async () => {
			const permissionsPath = `/o/headless-object/v1.0/object-entry-folders/${objectEntryFolder.id}/permissions`;

			const {items} = await apiHelpers.get(permissionsPath);

			await apiHelpers.put(permissionsPath, {
				data: items.map(({actionIds, roleName}) => ({
					actionIds:
						roleName === 'Asset Library Member'
							? [...actionIds, 'UPDATE']
							: actionIds,
					roleName,
				})),
			});

			await page.goto(permissionsURL);

			await expect(
				page.getByText(
					'These permissions are only applied to this folder and differ from the defaults.'
				)
			).toBeVisible();
		});
	}
);
