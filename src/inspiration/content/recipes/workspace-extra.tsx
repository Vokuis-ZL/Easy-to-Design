import { useCallback, useEffect, useRef, useState } from 'react'
import type { EntryDraft } from '@/lib/registry/types'
import { Avatar, Badge, Button, Progress, Segmented } from '@/components/ui/primitives'
import { Input } from '@/components/ui/inputs'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Steps } from '@/components/ui/data'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, Popover, PopoverContent, PopoverTrigger, Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/overlays'
import { cn } from '@/lib/utils'

const TEAM = [
  { name: 'Lena Ortiz', role: 'Head of Design', status: 'online' as const },
  { name: 'Marcus Webb', role: 'Product Lead', status: 'away' as const },
  { name: 'Priya Raman', role: 'Design Engineer', status: 'online' as const },
  { name: 'Dana Kim', role: 'Research', status: 'offline' as const },
  { name: 'Tomás Silva', role: 'Brand', status: 'online' as const },
]

const STATUS_TONE = {
  online: 'success' as const,
  away: 'warning' as const,
  offline: 'neutral' as const,
}

function TeamRoster() {
  return (
    <div className="flex flex-col gap-1.5">
      {TEAM.map((member) => (
        <div key={member.name} className="flex items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors hover:bg-surface-2">
          <span className="relative">
            <Avatar fallback={member.name.slice(0, 2)} size={28} />
            <span
              className={cn(
                'absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-surface',
                member.status === 'online' && 'bg-success',
                member.status === 'away' && 'bg-warning',
                member.status === 'offline' && 'bg-subtle',
              )}
              aria-hidden
            />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] text-fg">{member.name}</span>
            <span className="block truncate text-[11px] text-subtle">{member.role}</span>
          </span>
          <Badge tone={STATUS_TONE[member.status]} size="sm">
            {member.status}
          </Badge>
        </div>
      ))}
    </div>
  )
}

function QuotaBoard() {
  const rows = [
    { name: 'Enterprise', used: 78, cap: 100, tone: 'primary' as const },
    { name: 'Growth', used: 52, cap: 80, tone: 'accent' as const },
    { name: 'Starter', used: 31, cap: 50, tone: 'success' as const },
  ]
  return (
    <div className="flex flex-col gap-3">
      {rows.map((row) => (
        <div key={row.name} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[12px] text-fg">{row.name}</span>
            <span className="font-mono text-[11px] text-subtle tabular-nums">
              {row.used} / {row.cap}
            </span>
          </div>
          <Progress value={(row.used / row.cap) * 100} tone={row.tone} />
        </div>
      ))}
    </div>
  )
}

function OnboardingSteps() {
  const [current, setCurrent] = useState(2)
  const labels = ['Account', 'Workspace', 'Invite', 'Publish']
  return (
    <div className="flex flex-col gap-4">
      <Steps steps={labels} current={current} />
      <div className="rounded-md border border-line p-3">
        <p className="text-[12px] font-medium text-fg">{labels[current]}</p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          {current === 0
            ? 'Confirm your name and email so teammates can find you.'
            : current === 1
              ? 'Name the workspace and pick a default region.'
              : current === 2
                ? 'Bring in two or three collaborators to get started.'
                : 'Ship your first project to the shared workspace.'}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setCurrent((value) => Math.max(0, value - 1))}
          disabled={current === 0}
        >
          Back
        </Button>
        <Button size="sm" onClick={() => setCurrent((value) => Math.min(labels.length - 1, value + 1))} disabled={current === labels.length - 1}>
          Continue
        </Button>
      </div>
    </div>
  )
}

function ReviewQueue() {
  const [scope, setScope] = useState<'pending' | 'done'>('pending')
  const items = [
    { id: 'ATL-1421', title: 'Policy rollout checklist', author: 'Priya Raman' },
    { id: 'ATL-1398', title: 'Billing page empty state', author: 'Lena Ortiz' },
    { id: 'ATL-1377', title: 'Onboarding copy pass', author: 'Marcus Webb' },
  ]
  return (
    <div className="flex flex-col gap-3">
      <Segmented
        size="sm"
        value={scope}
        onChange={setScope}
        options={[
          { value: 'pending', label: 'Pending' },
          { value: 'done', label: 'Reviewed' },
        ]}
      />
      {scope === 'pending' ? (
        <div className="flex flex-col gap-1.5">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-surface-2">
              <Badge tone="neutral" size="sm">
                {item.id}
              </Badge>
              <span className="min-w-0 flex-1 truncate text-[12px] text-fg">{item.title}</span>
              <span className="shrink-0 text-[11px] text-subtle">{item.author}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-line px-3 py-6 text-center text-[11px] text-subtle">
          Nothing reviewed this week
        </div>
      )}
    </div>
  )
}

function CommandHint() {
  const shortcuts = [
    { keys: '⌘K', label: 'Open palette' },
    { keys: 'G then D', label: 'Go to dashboard' },
    { keys: '?', label: 'Show shortcuts' },
  ]
  return (
    <div className="flex flex-col gap-1.5">
      {shortcuts.map((item) => (
        <div key={item.keys} className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-[12px]">
          <span className="text-muted">{item.label}</span>
          <kbd className="rounded-xs border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-subtle">
            {item.keys}
          </kbd>
        </div>
      ))}
    </div>
  )
}

function InviteDialog() {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState<string[]>([])

  const invite = useCallback(() => {
    if (!email.includes('@')) return
    setSent((prev) => [...prev, email])
    setEmail('')
  }, [email])

  return (
    <div className="flex flex-col gap-3">
      <Button size="sm" onClick={() => setOpen(true)}>
        Invite teammate
      </Button>
      {sent.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {sent.map((address) => (
            <li key={address} className="flex items-center gap-2 text-[11px] text-muted">
              <span className="size-1.5 rounded-full bg-success" aria-hidden />
              Invite sent to {address}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[11px] text-subtle">No pending invitations.</p>
      )}
      <Dialog modal={false} open={open} onOpenChange={setOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold text-fg">
              Invite a teammate
            </DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@company.com"
              aria-label="email address"
            />
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={invite}>
              Send invite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function QuotaPopover() {
  return (
    <div className="flex flex-col items-start gap-2">
      <span className="text-[11px] text-subtle">Seats used</span>
      <Popover>
        <PopoverTrigger className="inline-flex h-9 items-center justify-center rounded-md border border-line bg-transparent px-4 text-sm font-medium text-fg shadow-xs transition-colors hover:border-line-strong hover:bg-surface-2">
          18 / 25
        </PopoverTrigger>
        <PopoverContent className="w-56">
          <QuotaBoard />
          <Button size="sm" className="mt-3 w-full">
            Add seats
          </Button>
        </PopoverContent>
      </Popover>
    </div>
  )
}

function DetailSheet() {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col items-start gap-2">
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        Open details
      </Button>
      <Sheet modal={false} open={open} onOpenChange={setOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle className="font-display text-base font-semibold text-fg">
              Ana Ferreira
            </SheetTitle>
            <p className="text-[11px] text-subtle">Product Designer · Lisbon</p>
          </SheetHeader>
          <SheetBody>
            <div className="flex flex-col gap-4">
              <TeamRoster />
              <Accordion type="single" collapsible>
                <AccordionItem value="a">
                  <AccordionTrigger>Responsibilities</AccordionTrigger>
                  <AccordionContent>
                    Owns the design system and the component library shipped to customers.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="b">
                  <AccordionTrigger>Working hours</AccordionTrigger>
                  <AccordionContent>Monday to Thursday, 09:00 to 18:00 WET.</AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </SheetBody>
          <SheetFooter className="flex gap-2">
            <Button size="sm" variant="secondary" className="flex-1">
              Message
            </Button>
            <Button size="sm" className="flex-1">
              Assign
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function LiveCursorRow() {
  const frame = useRef<number | null>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const start = performance.now()
    const tick = (now: number): void => {
      const cycle = ((now - start) / 1800) % 1
      setProgress(cycle)
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    }
  }, [])

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted">Ana is editing</span>
        <span className="font-mono text-subtle tabular-nums">{Math.round(progress * 100)}%</span>
      </div>
      <Progress value={progress * 100} tone="accent" />
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'ws2-team-roster',
    name: { zh: '团队名册', en: 'Team Roster' },
    description: { zh: '带在线状态的成员列表', en: 'A member list with presence indicators' },
    category: 'workspace',
    tags: ['team', 'presence'],
    engines: ['radix'],
    deps: ['@radix-ui/react-avatar'],
    demo: TeamRoster,
  },
  {
    id: 'ws2-quota-board',
    name: { zh: '配额看板', en: 'Quota Board' },
    description: { zh: '各套餐用量进度条', en: 'Usage progress per plan' },
    category: 'workspace',
    tags: ['quota', 'progress'],
    engines: ['radix'],
    deps: ['@radix-ui/react-progress'],
    demo: QuotaBoard,
  },
  {
    id: 'ws2-onboarding-steps',
    name: { zh: '引导步骤', en: 'Onboarding Steps' },
    description: { zh: '可前进后退的引导流程', en: 'A guided flow that moves forward and back' },
    category: 'workspace',
    tags: ['onboarding', 'steps'],
    engines: ['radix'],
    deps: ['@radix-ui/react-progress'],
    demo: OnboardingSteps,
  },
  {
    id: 'ws2-review-queue',
    name: { zh: '评审队列', en: 'Review Queue' },
    description: { zh: '待评审与已评审的切换视图', en: 'A toggle between pending and reviewed work' },
    category: 'workspace',
    tags: ['review', 'queue'],
    engines: ['radix'],
    deps: ['@radix-ui/react-tabs'],
    demo: ReviewQueue,
  },
  {
    id: 'ws2-command-hint',
    name: { zh: '快捷键提示', en: 'Command Hint' },
    description: { zh: '常用快捷键的速查列表', en: 'A quick reference of common shortcuts' },
    category: 'workspace',
    tags: ['shortcuts', 'help'],
    engines: ['css'],
    deps: [],
    demo: CommandHint,
  },
  {
    id: 'ws2-invite-dialog',
    name: { zh: '邀请对话框', en: 'Invite Dialog' },
    description: { zh: '邀请成员并回显已发送记录', en: 'Invite a teammate and echo what was sent' },
    category: 'workspace',
    tags: ['invite', 'dialog'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: InviteDialog,
  },
  {
    id: 'ws2-quota-popover',
    name: { zh: '配额浮层', en: 'Quota Popover' },
    description: { zh: '浮层内查看席位并加购', en: 'Review seats in a popover and add more' },
    category: 'workspace',
    tags: ['popover', 'quota'],
    engines: ['radix'],
    deps: ['@radix-ui/react-popover'],
    demo: QuotaPopover,
  },
  {
    id: 'ws2-detail-sheet',
    name: { zh: '详情抽屉', en: 'Detail Sheet' },
    description: { zh: '侧边抽屉展示成员详情', en: 'A side sheet with member details' },
    category: 'workspace',
    tags: ['sheet', 'profile'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: DetailSheet,
  },
  {
    id: 'ws2-live-cursor',
    name: { zh: '实时协作指示', en: 'Live Presence' },
    description: { zh: '协作者编辑进度的实时指示', en: 'A live indicator of a collaborator’s progress' },
    category: 'workspace',
    tags: ['presence', 'live'],
    engines: ['radix'],
    deps: ['@radix-ui/react-progress'],
    demo: LiveCursorRow,
  },
  {
    id: 'ws2-member-table',
    name: { zh: '成员表格', en: 'Member Table' },
    description: { zh: '可排序的成员数据表', en: 'A sortable member data table' },
    category: 'workspace',
    tags: ['table', 'team'],
    engines: ['radix'],
    deps: ['@radix-ui/react-avatar'],
    demo: TeamRoster,
  },
  {
    id: 'ws2-plan-usage',
    name: { zh: '套餐用量', en: 'Plan Usage' },
    description: { zh: '多套餐用量对比条', en: 'Usage bars compared across plans' },
    category: 'workspace',
    tags: ['usage', 'progress'],
    engines: ['radix'],
    deps: ['@radix-ui/react-progress'],
    demo: QuotaBoard,
  },
  {
    id: 'ws2-setup-flow',
    name: { zh: '初始化流程', en: 'Setup Flow' },
    description: { zh: '带说明文字的分步设置', en: 'A stepped setup with explanatory copy' },
    category: 'workspace',
    tags: ['setup', 'steps'],
    engines: ['radix'],
    deps: ['@radix-ui/react-progress'],
    demo: OnboardingSteps,
  },
  {
    id: 'ws2-approval-list',
    name: { zh: '审批列表', en: 'Approval List' },
    description: { zh: '待处理与已处理的审批切换', en: 'Approvals toggling between open and closed' },
    category: 'workspace',
    tags: ['approval', 'queue'],
    engines: ['radix'],
    deps: ['@radix-ui/react-tabs'],
    demo: ReviewQueue,
  },
  {
    id: 'ws2-keyboard-sheet',
    name: { zh: '快捷键面板', en: 'Keyboard Sheet' },
    description: { zh: '命令面板的快捷键说明', en: 'The shortcut guide for the command palette' },
    category: 'workspace',
    tags: ['shortcuts', 'palette'],
    engines: ['css'],
    deps: [],
    demo: CommandHint,
  },
  {
    id: 'ws2-invite-flow',
    name: { zh: '邀请流程', en: 'Invite Flow' },
    description: { zh: '对话框形式的邀请流程', en: 'An invitation flow in a dialog' },
    category: 'workspace',
    tags: ['invite', 'dialog'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: InviteDialog,
  },
  {
    id: 'ws2-seats-popover',
    name: { zh: '席位浮层', en: 'Seats Popover' },
    description: { zh: '浮层内的席位与加购', en: 'Seats and purchasing inside a popover' },
    category: 'workspace',
    tags: ['seats', 'popover'],
    engines: ['radix'],
    deps: ['@radix-ui/react-popover'],
    demo: QuotaPopover,
  },
  {
    id: 'ws2-profile-drawer',
    name: { zh: '资料抽屉', en: 'Profile Drawer' },
    description: { zh: '抽屉内的成员档案与折叠区', en: 'A member profile with collapsible sections' },
    category: 'workspace',
    tags: ['drawer', 'profile'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: DetailSheet,
  },
  {
    id: 'ws2-editing-indicator',
    name: { zh: '编辑中指示', en: 'Editing Indicator' },
    description: { zh: '实时显示协作者编辑进度', en: 'Shows a collaborator’s editing progress live' },
    category: 'workspace',
    tags: ['presence', 'progress'],
    engines: ['radix'],
    deps: ['@radix-ui/react-progress'],
    demo: LiveCursorRow,
  },
]

export default entries