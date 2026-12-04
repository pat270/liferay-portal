/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	Action,
	Role,
	RoleSelectedActions,
} from '../default_permission/DefaultPermissionTypes';

export default function permissionsMatchDefaults({
	actions,
	defaultValues,
	roles,
	values,
}: {
	actions: Action[];
	defaultValues: RoleSelectedActions;
	roles: Role[];
	values: RoleSelectedActions;
}) {
	return roles.every((role) => {
		const defaultActionKeys = defaultValues[role.key] || [];
		const actionKeys = values[role.key] || [];

		return actions.every(
			({key}) =>
				(role.actions || []).includes(key) ||
				defaultActionKeys.includes(key) === actionKeys.includes(key)
		);
	});
}
