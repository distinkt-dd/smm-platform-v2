import { NavLink } from 'react-router'

const items = [
	{
		to: '/',
		label: 'Диалог',
		icon: (
			<path d='M20 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z' />
		),
	},
	{
        to: '/calendar',
        label: 'Календарь',
        icon: <path d="M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm2-2v4m10-4v4M3 10h18" />,
    },
    {
        to: '/profile',
		label: 'Профиль',
		icon: (
			<>
				<circle cx='12' cy='8' r='4' />
				<path d='M4.5 21a7.5 7.5 0 0 1 15 0' />
			</>
		),
	},
]

export function Navigation() {
	return (
		<nav
			aria-label='Основная навигация'
			className='fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface px-4 pb-[env(safe-area-inset-bottom)] phone:static phone:w-nav phone:shrink-0 phone:flex-col phone:border-t-0 phone:border-r phone:px-3 phone:py-6'
		>
			{items.map(item => (
				<NavLink
					key={item.to}
					to={item.to}
					end
					className={({ isActive }) =>
						`motion-action flex min-h-14 flex-1 items-center flex-col justify-center gap-1 rounded-control px-1 text-caption font-semibold phone:flex-none phone:flex-row phone:justify-start phone:gap-3 phone:px-4 phone:text-base ${isActive ? 'bg-surface-muted text-ink' : 'text-ink-muted hover:text-ink'}`
					}
				>
					<svg
						aria-hidden='true'
						width='20'
						height='20'
						viewBox='0 0 24 24'
						fill='none'
						stroke='currentColor'
						strokeWidth='1.8'
						strokeLinecap='round'
						strokeLinejoin='round'
					>
						{item.icon}
					</svg>
					{item.label}
				</NavLink>
			))}
		</nav>
	)
}
