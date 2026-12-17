import React from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  Film,
  Filter,
  HandCoins,
  HeartPulse,
  HelpCircle,
  Home,
  Info,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Moon,
  Palette,
  Pencil,
  PieChart,
  PiggyBank,
  Plane,
  Plus,
  PlusCircle,
  ReceiptText,
  RefreshCw,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sliders,
  Smartphone,
  Sparkles,
  Square,
  Store,
  Sun,
  Tag,
  Timer,
  Trash2,
  TrendingUp,
  UploadCloud,
  User,
  Users,
  Utensils,
  Wallet,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<string, LucideIcon> = {
  account_balance_wallet: Wallet,
  add: Plus,
  add_circle: PlusCircle,
  arrow_back: ArrowLeft,
  arrow_downward: ArrowDownLeft,
  arrow_upward: ArrowUpRight,
  auto_awesome: Sparkles,
  bolt: Zap,
  calendar_month: Calendar,
  calendar_today: Calendar,
  call_made: ArrowUpRight,
  call_received: ArrowDownLeft,
  chat: MessageSquare,
  check: Check,
  check_circle: CheckCircle2,
  chevron_left: ChevronLeft,
  chevron_right: ChevronRight,
  close: X,
  cloud_upload: UploadCloud,
  compare_arrows: ArrowLeftRight,
  currency_exchange: DollarSign,
  dark_mode: Moon,
  dashboard: LayoutDashboard,
  delete: Trash2,
  description: FileText,
  deselect: Square,
  download: Download,
  edit: Pencil,
  expand_more: ChevronDown,
  favorite: HeartPulse,
  file_open: FileText,
  filter_alt: Filter,
  filter_list: Filter,
  flight: Plane,
  forum: MessageSquare,
  group: Users,
  groups: Users,
  handshake: HandCoins,
  help: HelpCircle,
  history: Clock,
  home: Home,
  info: Info,
  insights: TrendingUp,
  install_mobile: Smartphone,
  light_mode: Sun,
  logout: LogOut,
  monitoring: Activity,
  movie: Film,
  palette: Palette,
  payments: Banknote,
  person: User,
  pie_chart: PieChart,
  receipt_long: ReceiptText,
  refresh: RefreshCw,
  restaurant: Utensils,
  savings: PiggyBank,
  schedule: Clock,
  search: Search,
  select_all: CheckSquare,
  sell: Tag,
  send: Send,
  settings: Settings,
  share: Share2,
  shopping_bag: ShoppingBag,
  shopping_cart: ShoppingCart,
  smartphone: Smartphone,
  sparkle: Sparkles,
  storefront: Store,
  table_chart: FileSpreadsheet,
  timer: Timer,
  trending_up: TrendingUp,
  tune: Sliders,
  upload_file: UploadCloud,
  verified_user: ShieldCheck,
  warning: AlertTriangle,
};

interface MaterialIconProps extends Omit<React.SVGAttributes<SVGSVGElement>, "fill"> {
  name: string;
  fill?: boolean;
  size?: number | string;
  className?: string;
}

/**
 * Unified Lucide SVG icon adapter replacing legacy Google Material Symbols font.
 */
export function MaterialIcon({
  name,
  fill = false,
  size = 20,
  className = "",
  ...props
}: MaterialIconProps) {
  const IconComponent = ICON_MAP[name] || BookOpen;
  const numericSize = typeof size === "number" ? size : parseInt(size, 10) || 20;

  return (
    <IconComponent
      size={numericSize}
      strokeWidth={fill ? 2.25 : 1.75}
      className={cn("shrink-0", className)}
      aria-hidden="true"
      {...props}
    />
  );
}

export default MaterialIcon;
