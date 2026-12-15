/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import permissionsMatchDefaults from '../../../../src/main/resources/META-INF/resources/js/main_view/permissions/permissionsMatchDefaults';

const ACTIONS = [
	{key: 'DELETE', label: 'Delete'},
	{key: 'UPDATE', label: 'Update'},
	{key: 'VIEW', label: 'View'},
];

const ROLES = [
	{key: 'Space Member', name: 'Space Member', type: '5'},
	{key: 'User', name: 'User', type: '1'},
];

describe('permissionsMatchDefaults', () => {
	it('matches the same permissions', () => {
		expect(
			permissionsMatchDefaults({
				actions: ACTIONS,
				defaultValues: {'Space Member': ['VIEW'], 'User': ['VIEW']},
				roles: ROLES,
				values: {'Space Member': ['VIEW'], 'User': ['VIEW']},
			})
		).toBe(true);
	});

	it('differs when a role has an action the defaults do not', () => {
		expect(
			permissionsMatchDefaults({
				actions: ACTIONS,
				defaultValues: {'Space Member': ['VIEW']},
				roles: ROLES,
				values: {'Space Member': ['UPDATE', 'VIEW']},
			})
		).toBe(false);
	});

	it('differs when a role lacks an action the defaults have', () => {
		expect(
			permissionsMatchDefaults({
				actions: ACTIONS,
				defaultValues: {'Space Member': ['VIEW'], 'User': ['VIEW']},
				roles: ROLES,
				values: {'Space Member': ['VIEW']},
			})
		).toBe(false);
	});

	it('matches empty permissions', () => {
		expect(
			permissionsMatchDefaults({
				actions: ACTIONS,
				defaultValues: {},
				roles: ROLES,
				values: {'Space Member': [], 'User': []},
			})
		).toBe(true);
	});

	it('differs when only one side is empty', () => {
		expect(
			permissionsMatchDefaults({
				actions: ACTIONS,
				defaultValues: {},
				roles: ROLES,
				values: {User: ['VIEW']},
			})
		).toBe(false);
	});

	it('ignores the order of roles and actions', () => {
		expect(
			permissionsMatchDefaults({
				actions: ACTIONS,
				defaultValues: {
					'Space Member': ['UPDATE', 'VIEW'],
					'User': ['DELETE', 'VIEW'],
				},
				roles: ROLES,
				values: {
					'Space Member': ['VIEW', 'UPDATE'],
					'User': ['VIEW', 'DELETE'],
				},
			})
		).toBe(true);
	});

	it('ignores roles and actions outside the matrix', () => {
		expect(
			permissionsMatchDefaults({
				actions: ACTIONS,
				defaultValues: {'Space Member': ['VIEW']},
				roles: ROLES,
				values: {
					'Owner': ['UPDATE'],
					'Space Member': ['PERMISSIONS', 'VIEW'],
				},
			})
		).toBe(true);
	});

	it('ignores inherited actions', () => {
		expect(
			permissionsMatchDefaults({
				actions: ACTIONS,
				defaultValues: {},
				roles: [
					{actions: ['VIEW'], key: 'User', name: 'User', type: '1'},
				],
				values: {User: ['VIEW']},
			})
		).toBe(true);
	});
});
