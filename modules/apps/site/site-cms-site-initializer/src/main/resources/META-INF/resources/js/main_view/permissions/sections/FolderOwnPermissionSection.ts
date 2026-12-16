/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {sub} from 'frontend-js-web';

import CMSDefaultPermissionService from '../../../common/services/CMSDefaultPermissionService';
import FolderService from '../../../common/services/FolderService';
import {DEPOT_CLASS_NAME} from '../../../common/utils/constants';
import {
	Action,
	ActionsMap,
	DefaultAssetTypes,
	RoleSelectedActions,
} from '../../default_permission/DefaultPermissionTypes';
import {
	DefaultPermissionsSource,
	OWN_PERMISSIONS,
	PermissionsSection,
} from '../PermissionsPageConfig';

function getDefaultValuesOrigin({className, name}: DefaultPermissionsSource) {
	const origin = sub(
		className === DEPOT_CLASS_NAME
			? Liferay.Language.get(
					'this-folder-got-its-permissions-from-the-space-x-when-it-was-created-moved-or-last-applied'
				)
			: Liferay.Language.get(
					'this-folder-got-its-permissions-from-the-folder-x-when-it-was-created-moved-or-last-applied'
				),
		name
	);

	return `${origin} ${Liferay.Language.get('changes-to-the-parent-do-not-affect-it')}`;
}

export default class FolderOwnPermissionSection implements PermissionsSection {
	readonly actions: Action[];
	readonly defaultValuesOrigin?: string;
	readonly description = Liferay.Language.get(
		'these-permissions-are-only-applied-to-this-folder'
	);
	readonly key = OWN_PERMISSIONS;
	readonly label = Liferay.Language.get('this-folder');

	private readonly defaultPermissionsSource?: DefaultPermissionsSource;
	private readonly objectEntryFolderId: number;

	constructor(
		actions: ActionsMap,
		objectEntryFolderId: number,
		defaultPermissionsSource?: DefaultPermissionsSource
	) {
		this.actions = actions[DefaultAssetTypes.OBJECT_ENTRY_FOLDERS] || [];
		this.defaultPermissionsSource = defaultPermissionsSource;
		this.objectEntryFolderId = objectEntryFolderId;

		if (defaultPermissionsSource) {
			this.defaultValuesOrigin = getDefaultValuesOrigin(
				defaultPermissionsSource
			);
		}
	}

	async loadDefaultValues(): Promise<RoleSelectedActions> {
		if (!this.defaultPermissionsSource) {
			return {};
		}

		const {classExternalReferenceCode, className} =
			this.defaultPermissionsSource;

		const {defaultPermissions} =
			await CMSDefaultPermissionService.getObjectEntry({
				classExternalReferenceCode,
				className,
			});

		return (
			JSON.parse(defaultPermissions)[
				DefaultAssetTypes.OBJECT_ENTRY_FOLDERS
			] || {}
		);
	}

	async loadValues(): Promise<RoleSelectedActions> {
		const {data, error} = await FolderService.getFolderPermissions(
			this.objectEntryFolderId
		);

		if (!data) {
			throw new Error(error);
		}

		const roleSelectedActions: RoleSelectedActions = {};

		for (const {actionIds, roleName} of data.items) {
			roleSelectedActions[roleName] = actionIds;
		}

		return roleSelectedActions;
	}
}
