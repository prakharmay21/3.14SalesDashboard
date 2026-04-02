'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import {
  LayoutDashboard, TrendingUp, ListChecks,
  Users, BarChart3, GitMerge, LogOut, Bell
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface SidebarProps {
  role: string
  user?: { name?: string | null; email?: string | null; image?: string | null }
}

const agentNav = [
  { href: '/campaigns', label: 'Campaigns', icon: LayoutDashboard },
  { href: '/follow-ups', label: 'Follow-Ups', icon: Bell },
  { href: '/aspirational', label: 'Aspirational', icon: TrendingUp },
  { href: '/onboarding', label: 'Onboarding', icon: GitMerge },
]

const managerNav = [
  ...agentNav,
  { href: '/agents', label: 'Agent Scorecard', icon: Users },
  { href: '/revenue', label: 'Revenue', icon: BarChart3 },
]

export default function Sidebar({ role, user }: SidebarProps) {
  const pathname = usePathname()
  const nav = role === 'manager' ? managerNav : agentNav

  return (
    <aside className="w-56 bg-white border-r border-gray-200 flex flex-col h-full shrink-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-100">
        <span className="text-2xl font-bold text-blue-700">3.14</span>
        <span className="ml-2 text-xs text-gray-400 font-medium tracking-wide uppercase">CRM</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
              pathname === href || pathname.startsWith(href + '/')
                ? 'bg-blue-50 text-blue-700'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            )}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </Link>
        ))}
      </nav>

      {/* Role badge */}
      {role === 'manager' && (
        <div className="px-5 py-2">
          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">
            Manager
          </span>
        </div>
      )}

      {/* User + Logout */}
      <div className="border-t border-gray-100 px-3 py-3">
        <div className="flex items-center gap-2 px-2 py-1 mb-1">
          {user?.image ? (
            <img src={user.image} alt="" className="w-7 h-7 rounded-full" />
          ) : (
            <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-bold">
              {user?.name?.[0]?.toUpperCase() ?? '?'}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-medium text-gray-800 truncate">{user?.name}</p>
            <p className="text-[10px] text-gray-400 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </aside>
  )
}
