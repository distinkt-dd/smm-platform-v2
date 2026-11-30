import { apiRequest, requireResponse } from '../../shared/api/api'

export type VkConnectionStatus = {
	configured: boolean
	connection: {
		vkUserId: string
		displayName: string
		url: string
		status: 'CONNECTED' | 'RECONNECT_REQUIRED'
	} | null
	pending: { id: string; displayName: string; vkUserId: string } | null
}

type VkCallback = {
	state: string
	code?: string
	deviceId?: string
	error?: string
}

let pendingCallback: VkCallback | undefined

export function captureVkCallback() {
	if (window.location.pathname !== '/profile') return
	const url = new URL(window.location.href)
	const state = url.searchParams.get('state')
	const code = url.searchParams.get('code')
	const error = url.searchParams.get('error')
	const deviceId = url.searchParams.get('device_id')
	if (!state || !(code || error)) return

	pendingCallback = {
		state,
		...(code ? { code } : {}),
		...(deviceId ? { deviceId } : {}),
		...(error ? { error } : {}),
	}
	for (const key of [
		'state',
		'code',
		'device_id',
		'error',
		'error_description',
		'type',
		'expires_in',
	]) {
		url.searchParams.delete(key)
	}
	window.history.replaceState(
		window.history.state,
		'',
		`${url.pathname}${url.search}${url.hash}`,
	)
}

export function takeVkCallback() {
	const callback = pendingCallback
	pendingCallback = undefined
	return callback
}

const endpoint = '/social/vk'

export function getVkConnection() {
	return requireResponse(apiRequest<VkConnectionStatus>(endpoint))
}

export function startVkConnection() {
	return requireResponse(
		apiRequest<{ url: string }>(`${endpoint}/start`, {
			method: 'POST',
			body: {},
		}),
	)
}

export function updateVkConnection(
	action: 'complete' | 'confirm' | 'cancel' | 'check' | 'disconnect',
	body: VkCallback | { id: string } | Record<string, never> = {},
) {
	return requireResponse(
		apiRequest<VkConnectionStatus>(`${endpoint}/${action}`, {
			method: 'POST',
			body,
		}),
	)
}
