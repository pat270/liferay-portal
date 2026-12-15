/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom';
import {render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {openToast} from 'frontend-js-components-web';
import {fetch, navigate} from 'frontend-js-web';
import React from 'react';

import {DEPOT_CLASS_NAME} from '../../../../src/main/resources/META-INF/resources/js/common/utils/constants';
import Permissions from '../../../../src/main/resources/META-INF/resources/js/main_view/permissions/Permissions';

jest.mock('frontend-js-components-web', () => ({
	...jest.requireActual('frontend-js-components-web'),
	openToast: jest.fn(),
}));

const mockFetch = fetch as jest.Mock;

const ACTIONS = {
	L_CONTENTS: [{key: 'VIEW', label: 'View Content'}],
	OBJECT_ENTRY_FOLDERS: [
		{key: 'UPDATE', label: 'Update'},
		{key: 'VIEW', label: 'View'},
	],
};

const BACK_URL = '/cms/contents';

const FOLDER_CLASS_NAME = 'com.liferay.object.model.ObjectEntryFolder';

const FOLDER_PERMISSIONS_RESPONSE = {
	json: async () => ({
		items: [
			{actionIds: ['VIEW'], roleName: 'Space Member'},
			{actionIds: ['VIEW'], roleName: 'User'},
		],
	}),
	ok: true,
	status: 200,
};

const ROLES = [
	{key: 'Space Member', name: 'Space Member', type: '5'},
	{actions: ['VIEW'], key: 'User', name: 'User', type: '1'},
];

function _getDefaultPermissionsResponse(
	defaultPermissions: Record<string, unknown>
) {
	return {
		json: async () => ({
			items: [{defaultPermissions: JSON.stringify(defaultPermissions)}],
		}),
		ok: true,
		status: 200,
	};
}

function _getCheckbox(roleKey: string, actionKey: string) {
	return screen.getByTestId(`row-checkbox-${roleKey}_${actionKey}`);
}

function _mockFolderPermissions() {
	mockFetch.mockResolvedValueOnce(FOLDER_PERMISSIONS_RESPONSE);
}

function _mockFolderPermissionsAndDefaults(
	subfolderDefaultPermissions: Record<string, string[]>
) {
	mockFetch.mockImplementation(async (url: string) =>
		url.includes('default-permissions')
			? _getDefaultPermissionsResponse({
					OBJECT_ENTRY_FOLDERS: subfolderDefaultPermissions,
				})
			: FOLDER_PERMISSIONS_RESPONSE
	);
}

function _renderFolder(
	defaultSections = ['subfolders', 'contents'],
	defaultPermissionsSource?: {
		classExternalReferenceCode: string;
		className: string;
		name: string;
	}
) {
	return render(
		<Permissions
			actions={ACTIONS}
			backURL={BACK_URL}
			className={FOLDER_CLASS_NAME}
			classPK={1}
			defaultPermissionsSource={defaultPermissionsSource}
			defaultSections={defaultSections as any}
			roles={ROLES}
		/>
	);
}

describe('Permissions', () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	it('shows the folder sections in the sidebar', async () => {
		_mockFolderPermissions();

		_renderFolder();

		expect(
			screen.getByRole('heading', {name: 'permissions'})
		).toBeInTheDocument();
		expect(
			screen.getByRole('heading', {name: 'this-folder'})
		).toBeInTheDocument();
		expect(screen.getByText('subfolders')).toBeInTheDocument();
		expect(screen.queryByText('files')).not.toBeInTheDocument();

		await screen.findByText('Space Member');

		await userEvent.click(screen.getByText('contents'));

		expect(
			screen.getByRole('heading', {name: 'contents'})
		).toBeInTheDocument();
	});

	it('shows the files section for a folder that holds files', async () => {
		_mockFolderPermissions();

		_renderFolder(['subfolders', 'files']);

		expect(screen.getByText('files')).toBeInTheDocument();
		expect(screen.queryByText('contents')).not.toBeInTheDocument();

		await screen.findByText('Space Member');
	});

	it('shows the subfolders section for a folder outside contents and files', async () => {
		_mockFolderPermissions();

		_renderFolder(['subfolders']);

		await screen.findByText('Space Member');

		await userEvent.click(screen.getByText('subfolders'));

		expect(
			screen.getByRole('heading', {name: 'subfolders'})
		).toBeInTheDocument();
	});

	it('shows the folder roles and their current permissions', async () => {
		_mockFolderPermissions();

		_renderFolder();

		await screen.findByText('Space Member');

		expect(screen.getByText('User')).toBeInTheDocument();
		expect(screen.getByText('Update')).toBeInTheDocument();
		expect(screen.getByText('View')).toBeInTheDocument();

		expect(_getCheckbox('Space Member', 'VIEW')).toBeChecked();
		expect(_getCheckbox('Space Member', 'UPDATE')).not.toBeChecked();
	});

	it('shows inherited permissions as checked and read only', async () => {
		_mockFolderPermissions();

		_renderFolder();

		await screen.findByText('User');

		expect(_getCheckbox('User', 'VIEW')).toBeChecked();
		expect(_getCheckbox('User', 'VIEW')).toBeDisabled();
		expect(_getCheckbox('User', 'UPDATE')).toBeEnabled();
	});

	it('keeps changes across sections without saving them', async () => {
		_mockFolderPermissions();

		_renderFolder();

		await screen.findByText('Space Member');

		await userEvent.click(_getCheckbox('Space Member', 'UPDATE'));

		expect(_getCheckbox('Space Member', 'UPDATE')).toBeChecked();

		await userEvent.click(screen.getByText('subfolders'));
		await userEvent.click(screen.getByText('this-folder'));

		expect(_getCheckbox('Space Member', 'UPDATE')).toBeChecked();
		expect(mockFetch).toHaveBeenCalledTimes(1);
	});

	it('loads the folder permissions once when the folder section is reopened while they load', async () => {
		let resolveFetch: (response: unknown) => void = () => {};

		mockFetch.mockReturnValueOnce(
			new Promise((resolve) => {
				resolveFetch = resolve;
			})
		);

		_renderFolder();

		await userEvent.click(screen.getByText('subfolders'));
		await userEvent.click(screen.getByText('this-folder'));

		resolveFetch(FOLDER_PERMISSIONS_RESPONSE);

		await screen.findByText('Space Member');

		await userEvent.click(_getCheckbox('Space Member', 'UPDATE'));

		expect(_getCheckbox('Space Member', 'UPDATE')).toBeChecked();
		expect(mockFetch).toHaveBeenCalledTimes(1);
	});

	it('filters the roles', async () => {
		_mockFolderPermissions();

		_renderFolder();

		await screen.findByText('Space Member');

		await userEvent.type(screen.getByPlaceholderText('search-for'), 'spa');

		expect(screen.getByText('Space Member')).toBeInTheDocument();
		expect(screen.queryByText('User')).not.toBeInTheDocument();
	});

	it('shows an error when the permissions cannot be loaded', async () => {
		mockFetch.mockResolvedValueOnce({
			json: async () => ({title: 'Not allowed'}),
			ok: false,
			status: 403,
		});

		_renderFolder();

		await waitFor(() =>
			expect(openToast).toHaveBeenCalledWith({
				message: 'Not allowed',
				type: 'danger',
			})
		);

		expect(screen.queryByText('Space Member')).not.toBeInTheDocument();
	});

	it('describes the folder section', async () => {
		_mockFolderPermissions();

		_renderFolder();

		expect(
			screen
				.getByText('these-permissions-are-only-applied-to-this-folder')
				.closest('.alert-info')
		).toBeInTheDocument();

		await screen.findByText('Space Member');
	});

	it('tells when the folder permissions match the parent folder defaults', async () => {
		_mockFolderPermissionsAndDefaults({'Space Member': ['VIEW']});

		_renderFolder(['subfolders'], {
			classExternalReferenceCode: 'PARENT',
			className: FOLDER_CLASS_NAME,
			name: 'Parent Folder',
		});

		expect(
			(
				await screen.findByText(
					'these-permissions-are-only-applied-to-this-folder-and-match-the-defaults'
				)
			).closest('.alert-info')
		).toBeInTheDocument();
		expect(
			screen.getByText(
				'this-folder-got-its-permissions-from-the-folder-x-when-it-was-created-moved-or-last-applied changes-to-the-parent-do-not-affect-it'
			)
		).toBeInTheDocument();
		expect(
			screen.queryByText(
				'these-permissions-are-only-applied-to-this-folder'
			)
		).not.toBeInTheDocument();
		expect(mockFetch).toHaveBeenCalledTimes(2);
	});

	it('tells when the folder permissions differ from the space defaults', async () => {
		_mockFolderPermissionsAndDefaults({'Space Member': ['UPDATE', 'VIEW']});

		_renderFolder(['subfolders'], {
			classExternalReferenceCode: 'SPACE',
			className: DEPOT_CLASS_NAME,
			name: 'Space',
		});

		expect(
			await screen.findByText(
				'these-permissions-are-only-applied-to-this-folder-and-differ-from-the-defaults'
			)
		).toBeInTheDocument();
		expect(
			screen.getByText(
				'this-folder-got-its-permissions-from-the-space-x-when-it-was-created-moved-or-last-applied changes-to-the-parent-do-not-affect-it'
			)
		).toBeInTheDocument();
	});

	it('tells whether the folder permissions match the defaults while they are changed', async () => {
		_mockFolderPermissionsAndDefaults({'Space Member': ['VIEW']});

		_renderFolder(['subfolders'], {
			classExternalReferenceCode: 'SPACE',
			className: DEPOT_CLASS_NAME,
			name: 'Space',
		});

		await screen.findByText(
			'these-permissions-are-only-applied-to-this-folder-and-match-the-defaults'
		);

		await userEvent.click(_getCheckbox('Space Member', 'UPDATE'));

		expect(
			screen.getByText(
				'these-permissions-are-only-applied-to-this-folder-and-differ-from-the-defaults'
			)
		).toBeInTheDocument();

		await userEvent.click(_getCheckbox('Space Member', 'UPDATE'));

		expect(
			screen.getByText(
				'these-permissions-are-only-applied-to-this-folder-and-match-the-defaults'
			)
		).toBeInTheDocument();
	});

	it('shows the permissions without the defaults info when the defaults cannot be loaded', async () => {
		mockFetch.mockImplementation(async (url: string) =>
			url.includes('default-permissions')
				? {json: async () => ({items: []}), ok: true, status: 200}
				: FOLDER_PERMISSIONS_RESPONSE
		);

		_renderFolder(['subfolders'], {
			classExternalReferenceCode: 'SPACE',
			className: DEPOT_CLASS_NAME,
			name: 'Space',
		});

		await screen.findByText('Space Member');

		await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));

		expect(
			screen.queryByText(
				'these-permissions-are-only-applied-to-this-folder-and-match-the-defaults'
			)
		).not.toBeInTheDocument();
		expect(
			screen.queryByText(
				'these-permissions-are-only-applied-to-this-folder-and-differ-from-the-defaults'
			)
		).not.toBeInTheDocument();
		expect(openToast).not.toHaveBeenCalled();
	});

	it('does not show a sidebar for an item', () => {
		render(
			<Permissions
				actions={{}}
				backURL={BACK_URL}
				className="com.liferay.object.model.ObjectDefinition#Z7P5"
				classPK={1}
				defaultSections={[]}
				roles={[]}
			/>
		);

		expect(
			screen.getByRole('heading', {level: 2, name: 'permissions'})
		).toBeInTheDocument();
		expect(screen.queryByText('this-folder')).not.toBeInTheDocument();
	});

	it('returns to the previous view on cancel', async () => {
		_mockFolderPermissions();

		_renderFolder();

		await screen.findByText('Space Member');

		await userEvent.click(screen.getByRole('button', {name: 'cancel'}));

		expect(navigate).toHaveBeenCalledWith(BACK_URL);
	});

	it('links the back button to the previous view', async () => {
		_mockFolderPermissions();

		_renderFolder();

		await screen.findByText('Space Member');

		expect(screen.getByRole('button', {name: 'back'})).toHaveAttribute(
			'href',
			BACK_URL
		);
	});
});
