// @vitest-environment jsdom
import { StrictMode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { captureVkCallback } from '../src/entities/vk-connection/api'
import { VkConnection } from '../src/widgets/profile/VkConnection'

afterEach(() => {
	cleanup()
	window.history.replaceState(null, '', '/')
	vi.unstubAllEnvs()
	vi.unstubAllGlobals()
})

it('убирает OAuth-параметры из адреса и завершает callback один раз в StrictMode', async () => {
	HTMLDialogElement.prototype.showModal = function () {
		this.setAttribute('open', '')
	}
	HTMLDialogElement.prototype.close = function () {
		this.removeAttribute('open')
	}
	vi.stubEnv('VITE_API_URL', '/api')
	const fetchMock = vi
		.fn()
		.mockResolvedValueOnce(
			Response.json({
				configured: true,
				connection: null,
				pending: { id: 'pending-id', displayName: 'Анна VK', vkUserId: '123' },
			}),
		)
		.mockResolvedValueOnce(
			Response.json({
				configured: true,
				pending: null,
				connection: {
					displayName: 'Анна VK',
					vkUserId: '123',
					status: 'CONNECTED',
					url: 'https://vk.ru/id123',
				},
			}),
		)
	vi.stubGlobal('fetch', fetchMock)
	window.history.replaceState(
		null,
		'',
		'/profile?keep=tab&state=oauth-state&code=oauth-code&device_id=vk-device',
	)
	captureVkCallback()
	expect(window.location.search).toBe('?keep=tab')

	render(
		<StrictMode>
			<VkConnection />
		</StrictMode>,
	)
	await screen.findByRole('dialog', { name: 'Подключить страницу ВКонтакте?' })
	expect(fetchMock).toHaveBeenCalledTimes(1)
	expect(fetchMock).toHaveBeenNthCalledWith(
		1,
		'/api/social/vk/complete',
		expect.objectContaining({
			body: JSON.stringify({
				state: 'oauth-state',
				code: 'oauth-code',
				deviceId: 'vk-device',
			}),
		}),
	)
	fireEvent.click(
		screen.getByRole('button', { name: 'Подключить', exact: true }),
	)
	expect(
		(await screen.findByRole('link', { name: 'Анна VK' })).getAttribute('href'),
	).toBe('https://vk.ru/id123')
	expect(fetchMock).toHaveBeenNthCalledWith(
		2,
		'/api/social/vk/confirm',
		expect.objectContaining({
			body: JSON.stringify({ id: 'pending-id' }),
		}),
	)
})
