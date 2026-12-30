"use client";

import {
  ArmchairIcon, BlueprintIcon, CarIcon, CarProfileIcon, CodeIcon, CompassToolIcon, CpuIcon, DesktopIcon, DesktopTowerIcon, EngineIcon, FireIcon, ForkKnifeIcon, GearSixIcon, HairDryerIcon, HammerIcon, HardHatIcon, LightningIcon, MotorcycleIcon, PipeIcon, PlugIcon, RulerIcon, ScissorsIcon, SnowflakeIcon, SolarPanelIcon, StorefrontIcon, TreeIcon, TruckIcon, WallIcon,
  ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon, AtomIcon, BackpackIcon, BankIcon, BarbellIcon, BookBookmarkIcon, BookOpenTextIcon,
  BooksIcon, BriefcaseIcon, CalculatorIcon, CalendarDotsIcon, CaretDownIcon, CameraIcon, CardsIcon, ChalkboardTeacherIcon, ChartLineUpIcon, ChatCircleDotsIcon,
  CheckIcon, ClockCounterClockwiseIcon, CoinsIcon, CompassIcon, CookingPotIcon, CrossIcon, DnaIcon, DotsThreeIcon, FeatherIcon,
  FileTextIcon, FlameIcon, FlaskIcon, FunctionIcon, GlobeHemisphereEastIcon, HouseLineIcon, LaptopIcon, LightbulbIcon,
  MagnifyingGlassIcon, MathOperationsIcon, MonitorIcon, MoonIcon, MosqueIcon, NotePencilIcon, PaletteIcon, PathIcon, PenNibIcon,
  PencilLineIcon, PlantIcon, PlusIcon, ScrollIcon, SpeakerHighIcon, SpeakerSlashIcon, StudentIcon, SunIcon, TestTubeIcon,
  ArrowSquareOutIcon, CopyIcon, HandSwipeRightIcon, NewspaperIcon, PaperPlaneRightIcon, PuzzlePieceIcon, TimerIcon, TrophyIcon, VideoCameraIcon, YoutubeLogoIcon,
  DotsThreeVerticalIcon, ExportIcon, ListIcon, PlusSquareIcon,
  TranslateIcon, TrashIcon, UploadSimpleIcon, UsersIcon, UsersThreeIcon, WrenchIcon, XIcon,
} from "@phosphor-icons/react";
import type { Icon, IconProps } from "@phosphor-icons/react";

/** Small controls: one solid line, in the text colour. */
const line = (Base: Icon) =>
  function LineIcon(props: IconProps) {
    return <Base weight="bold" aria-hidden="true" {...props} />;
  };
/** Pictures: an outline in the text colour over a gold shape. See `.duo` in globals.css. */
const duo = (Base: Icon) =>
  function DuoIcon({ className = "", ...props }: IconProps) {
    return <Base weight="duotone" aria-hidden="true" className={`duo ${className}`} {...props} />;
  };

export const ArrowLeft = line(ArrowLeftIcon);
export const ArrowRight = line(ArrowRightIcon);
export const ArrowUp = line(ArrowUpIcon);
export const Camera = line(CameraIcon);
export const ChevronDown = line(CaretDownIcon);
export const Check = line(CheckIcon);
export const History = line(ClockCounterClockwiseIcon);
export const Monitor = line(MonitorIcon);
export const MoreHorizontal = line(DotsThreeIcon);
export const Plus = line(PlusIcon);
export const Search = line(MagnifyingGlassIcon);
export const SquarePen = line(NotePencilIcon);
export const Trash2 = line(TrashIcon);
export const Volume2 = line(SpeakerHighIcon);
export const VolumeX = line(SpeakerSlashIcon);
export const X = line(XIcon);
export const Copy = line(CopyIcon);
export const Out = line(ArrowSquareOutIcon);
export const Send = line(PaperPlaneRightIcon);
export const Share = line(ExportIcon);
export const AddSquare = line(PlusSquareIcon);
export const Dots = line(DotsThreeVerticalIcon);
export const Menu = line(ListIcon);

export const Bulb = duo(LightbulbIcon);
export const Calendar = duo(CalendarDotsIcon);
export const Cards = duo(CardsIcon);
export const FileText = duo(FileTextIcon);
export const FileUp = duo(UploadSimpleIcon);
export const Flame = duo(FlameIcon);
export const Library = duo(BooksIcon);
export const MessageCircle = duo(ChatCircleDotsIcon);
export const Moon = duo(MoonIcon);
export const PenLine = duo(PencilLineIcon);
export const Practice = duo(BarbellIcon);
export const Repair = duo(WrenchIcon);
export const Route = duo(PathIcon);
export const School = duo(BackpackIcon);
export const Sun = duo(SunIcon);
export const Users = duo(UsersIcon);
export const Group = duo(UsersThreeIcon);
export const News = duo(NewspaperIcon);
export const Puzzle = duo(PuzzlePieceIcon);
export const Swipe = duo(HandSwipeRightIcon);
export const Timer = duo(TimerIcon);
export const Trophy = duo(TrophyIcon);
export const Video = duo(VideoCameraIcon);
export const Youtube = duo(YoutubeLogoIcon);

export const ROLE_ICONS = {
  student: duo(StudentIcon),
  parent: duo(UsersThreeIcon),
  teacher: duo(ChalkboardTeacherIcon),
  other: duo(CompassIcon),
};

const SUBJECT_ICONS: Record<string, ReturnType<typeof duo>> = {
  core_maths: duo(MathOperationsIcon),
  english: duo(BookOpenTextIcon),
  int_science: duo(FlaskIcon),
  social: duo(UsersThreeIcon),
  emaths: duo(FunctionIcon),
  physics: duo(AtomIcon),
  chemistry: duo(TestTubeIcon),
  biology: duo(DnaIcon),
  economics: duo(ChartLineUpIcon),
  government: duo(BankIcon),
  geography: duo(GlobeHemisphereEastIcon),
  history: duo(ScrollIcon),
  literature: duo(FeatherIcon),
  crs: duo(CrossIcon),
  irs: duo(MosqueIcon),
  french: duo(TranslateIcon),
  fin_accounting: duo(CalculatorIcon),
  cost_accounting: duo(CoinsIcon),
  business: duo(BriefcaseIcon),
  ict: duo(LaptopIcon),
  graphic: duo(PenNibIcon),
  gka: duo(PaletteIcon),
  food: duo(CookingPotIcon),
  living: duo(HouseLineIcon),
  agric: duo(PlantIcon),
  design_comm: duo(CompassToolIcon),
  auto_metal: duo(EngineIcon),
  building_wood: duo(HardHatIcon),
  electrical_electronic: duo(LightningIcon),
  tech_drawing: duo(RulerIcon),
  building_con: duo(WallIcon),
  woodwork: duo(TreeIcon),
  metalwork: duo(HammerIcon),
  auto_mech: duo(WrenchIcon),
  applied_elec: duo(PlugIcon),
  electronics: duo(CpuIcon),
  entrepreneurship: duo(StorefrontIcon),
  t_building: duo(WallIcon),
  t_wood: duo(TreeIcon),
  t_furniture: duo(ArmchairIcon),
  t_plumbing: duo(PipeIcon),
  t_drafting: duo(BlueprintIcon),
  t_electrical: duo(LightningIcon),
  t_electronics: duo(CpuIcon),
  t_refrigeration: duo(SnowflakeIcon),
  t_solar: duo(SolarPanelIcon),
  t_mechanical: duo(GearSixIcon),
  t_welding: duo(FireIcon),
  t_vehicle: duo(CarIcon),
  t_heavy: duo(TruckIcon),
  t_autobody: duo(CarProfileIcon),
  t_small_engine: duo(MotorcycleIcon),
  t_it: duo(DesktopIcon),
  t_hardware: duo(DesktopTowerIcon),
  t_software: duo(CodeIcon),
  t_graphic: duo(PenNibIcon),
  t_fashion: duo(ScissorsIcon),
  t_catering: duo(ForkKnifeIcon),
  t_cosmetology: duo(HairDryerIcon),
};
const OtherIcon = duo(BookBookmarkIcon);

export function SubjectIcon({ id, className = "size-6" }: { id: string; className?: string }) {
  const Shape = SUBJECT_ICONS[id] ?? OtherIcon;
  return <Shape className={`shrink-0 ${className}`} />;
}
