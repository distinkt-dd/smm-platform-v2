import { useEffect, useId, useRef, useState } from 'react'
import {
	getVkConnection,
	startVkConnection,
	takeVkCallback,
	updateVkConnection,
	type VkConnectionStatus,
} from '../../entities/vk-connection/api'
import { Button, LoadingSkeleton } from '../../shared/ui'
import { ConfirmationDialog } from '../../shared/ui/confirmation-dialog'

const secondaryButton =
	'min-h-12 rounded-control border border-line px-4 font-semibold disabled:opacity-50'

function errorMessage(error: unknown) {
	return error instanceof Error
		? error.message
		: 'Не удалось проверить подключение ВКонтакте.'
}

export function VkConnection() {
	const titleId = useId()
	const [status, setStatus] = useState<VkConnectionStatus>()
	const [busy, setBusy] = useState(true)
	const [error, setError] = useState('')
	const [dialogError, setDialogError] = useState('')
	const [disconnect, setDisconnect] = useState(false)
	const initial = useRef<{
		request: Promise<VkConnectionStatus>
		denied: boolean
	} | null>(null)

	useEffect(() => {
		let active = true
		if (!initial.current) {
			const callback = takeVkCallback()
			initial.current = {
				request: callback
					? updateVkConnection('complete', callback)
					: getVkConnection(),
				denied: Boolean(callback?.error),
			}
		}
		const { request, denied } = initial.current
		void request
			.then((result) => {
				if (!active) return
				setStatus(result)
				if (denied) setError('Подключение в VK отменено.')
			})
			.catch((err: unknown) => {
				if (active) setError(errorMessage(err))
			})
			.finally(() => {
				if (active) setBusy(false)
			})
		return () => {
			active = false
		}
	}, [])

	async function run(
		work: () => Promise<VkConnectionStatus>,
		fromDialog = false,
	) {
		setBusy(true)
		setError('')
		setDialogError('')
		try {
			setStatus(await work())
			setDisconnect(false)
		} catch (err) {
			if (fromDialog) setDialogError(errorMessage(err))
			else setError(errorMessage(err))
		} finally {
			setBusy(false)
		}
	}

	async function connect() {
		setBusy(true)
		setError('')
		try {
			const { url } = await startVkConnection()
			const authorize = new URL(url)
			if (
				authorize.origin !== 'https://id.vk.ru' ||
				authorize.pathname !== '/authorize'
			) {
				throw new Error('Не удалось открыть страницу согласия ВКонтакте.')
			}
			if (
				authorize.searchParams.get('redirect_uri') !==
				`${window.location.origin}/profile`
			) {
				throw new Error(
					'Откройте профиль по настроенному HTTPS-адресу для подключения ВКонтакте.',
				)
			}
			window.location.assign(authorize.href)
		} catch (err) {
			setError(errorMessage(err))
			setBusy(false)
		}
	}

	const connection = status?.connection
	const candidate = status?.pending
	return (
		<section
			aria-labelledby={titleId}
			className="flex min-w-0 flex-col gap-4 border-t border-line pt-5"
		>
			<h2 id={titleId}>ВКонтакте</h2>
			{!status && busy && (
				<LoadingSkeleton
					label="Проверяем подключение…"
					blocks={["h-5 w-40", "h-12 w-32"]}
				/>
			)}
			{status && !status.configured && (
				<p className="text-ink-muted">Подключение ВКонтакте пока недоступно.</p>
			)}
			{connection && (
				<div className="flex flex-col gap-1">
					<a
						className="self-start break-all text-link underline"
						href={connection.url}
						target="_blank"
						rel="noreferrer"
					>
						{connection.displayName}
					</a>
					<p role="status" className="text-caption text-ink-muted">
						{connection.status === 'CONNECTED'
							? 'Страница подключена'
							: 'Требуется переподключение'}
					</p>
				</div>
			)}
			{error && (
				<p role="alert" className="text-ink">
					{error}
				</p>
			)}
			{!status && !busy && (
				<Button
					onClick={() => {
						void run(getVkConnection)
					}}
				>
					Повторить
				</Button>
			)}
			{status?.configured && !candidate && (
				<div className="flex flex-wrap gap-2">
					{connection?.status === 'CONNECTED' && (
						<button
							type="button"
							className={secondaryButton}
							disabled={busy}
							onClick={() => {
								void run(() => updateVkConnection('check'))
							}}
						>
							{busy ? 'Проверяем…' : 'Проверить доступ'}
						</button>
					)}
					<button
						type="button"
						className={secondaryButton}
						disabled={busy}
						onClick={() => {
							void connect()
						}}
					>
						{connection ? 'Подключить заново' : 'Подключить ВКонтакте'}
					</button>
					{connection && (
						<button
							type="button"
							className={secondaryButton}
							disabled={busy}
							onClick={() => setDisconnect(true)}
						>
							Отключить
						</button>
					)}
				</div>
			)}
			{candidate && (
				<ConfirmationDialog
					title={
						connection && connection.vkUserId !== candidate.vkUserId
							? 'Заменить страницу ВКонтакте?'
							: 'Подключить страницу ВКонтакте?'
					}
					description={`Страница «${candidate.displayName}» будет привязана к вашему профилю.`}
					confirmLabel="Подключить"
					pending={busy}
					error={dialogError}
					onConfirm={() => {
						void run(
							() => updateVkConnection('confirm', { id: candidate.id }),
							true,
						)
					}}
					onCancel={() => {
						void run(() => updateVkConnection('cancel'), true)
					}}
				/>
			)}
			{disconnect && (
				<ConfirmationDialog
					title="Отключить ВКонтакте?"
					description="Чтобы снова использовать эту страницу, потребуется подключить её заново."
					confirmLabel="Отключить"
					pending={busy}
					error={dialogError}
					onConfirm={() => {
						void run(() => updateVkConnection('disconnect'), true)
					}}
					onCancel={() => {
						setDisconnect(false)
						setDialogError('')
					}}
				/>
			)}
		</section>
	)
}
