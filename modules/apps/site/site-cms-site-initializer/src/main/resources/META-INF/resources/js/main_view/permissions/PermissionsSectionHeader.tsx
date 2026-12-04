/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import React from 'react';

interface PermissionsSectionHeaderProps {
	label: string;
}

export default function PermissionsSectionHeader({
	label,
}: PermissionsSectionHeaderProps) {
	return <h2 className="text-5">{label}</h2>;
}
