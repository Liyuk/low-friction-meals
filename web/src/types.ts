// Strict TypeScript domain contracts for Low-Friction Meals v2.2.0

type Lang = 'zh' | 'en';
type TabId = 'tonight' | 'videos' | 'fridge' | 'log';
type KitchenMode = 'sample' | 'blank';
type WakeLockStatus = 'idle' | 'active' | 'off' | 'unsupported';
type MoodTier = 'exhausted_10m' | 'normal_20m' | 'weekend_40m';
type IngredientGroupId =
  | 'pork'
  | 'beef_lamb'
  | 'poultry'
  | 'seafood'
  | 'eggs_dairy'
  | 'tofu_soy'
  | 'vegetables'
  | 'mushrooms'
  | 'cured_frozen_pantry'
  | 'grains_noodles';
type DishFormatId = 'stir_fry' | 'braise_steam' | 'soup_hotpot' | 'one_pot_staple' | 'cold_no_cook';
type UserFolderKey = 'signature' | 'weekend_try' | 'emergency_10m';
type BookmarkFolderId = 'all' | 'favorites' | UserFolderKey | 'custom';
type StockState = 'plenty' | 'low' | 'out';
type PrepFriction = 'zero_prep' | 'rinse_only' | 'chop_required';
type SlotRole =
  | 'instant_meal'
  | 'staple_dry'
  | 'staple_frozen'
  | 'protein'
  | 'produce_easy'
  | 'produce_prep'
  | 'condiment'
  | 'weekend_novelty';
type Archetype = 'one_pot' | 'base_plus_topping' | 'freezer_rescue' | 'fridge_sweep';
type EnergyLevel = 'exhausted_5m' | 'normal_15m' | 'weekend_40m';

interface ReceiptProvenance {
  receipt_id: string;
  line_idx: number;
  date: string;
  store_std: string;
  raw_name: string;
  line_total: number;
}

interface PantryItem {
  item_id: string;
  name_zh: string;
  name_en: string;
  tier: 1 | 2 | 3;
  slot_role: SlotRole;
  stock_state: StockState;
  servings_remaining: number;
  prep_friction: PrepFriction;
  prep_window_days: number | null;
  restocked_on?: string | null;
  expires_on?: string | null;
  unit_cost_usd: number;
  whitelist_id?: string | null;
  preferred_store?: string | null;
  baseline_price_usd?: number | null;
  price_unit?: string | null;
  is_prep_chain_base?: boolean;
  tags: string[];
  last_receipt?: ReceiptProvenance | null;
}

interface IngestedReceiptSummary {
  receipt_id: string;
  file_hash: string;
  date: string;
  store_std: string;
  line_indices: number[];
  items_added: number;
}

interface UnmappedSku {
  receipt_id: string;
  line_idx: number;
  category: string;
  raw_name: string;
  product_name_en: string;
  product_name_zh: string;
  suggested_tier?: number;
}

interface PantryState {
  as_of_date: string;
  zero_thought_waterline: number;
  tier3_max_items: number;
  items: PantryItem[];
  ingested_receipts: IngestedReceiptSummary[];
  unmapped_skus: UnmappedSku[];
}

interface BlockSlot {
  slot_label_zh: string;
  slot_label_en: string;
  any_tags: string[];
  consume_servings: number;
}

interface PrepChainSpec {
  produces_base_id: string;
  base_name_zh?: string;
  base_name_en?: string;
  base_tags?: string[];
  label_zh: string;
  label_en: string;
  serves_extra_meals: number;
  next_meal_hook_zh: string;
  next_meal_hook_en: string;
}

interface MealBlock {
  block_id: string;
  archetype: Archetype;
  name_zh: string;
  name_en: string;
  energy_level: EnergyLevel;
  prep_minutes: number;
  pans_required: number;
  knife_required: boolean;
  required_equipment: string[];
  required_slots: BlockSlot[];
  optional_slots: BlockSlot[];
  prep_chain: PrepChainSpec | null;
  steps_summary_zh: string;
  steps_summary_en: string;
}

interface ConsumedEntry {
  item_id: string;
  servings_used: number;
  est_cost_usd: number;
}

interface WastedEntry {
  item_id: string;
  note: string;
}

interface MealLogEntry {
  log_id: string;
  date: string;
  meal_slot?: string;
  block_id: string;
  block_name_en: string;
  block_name_zh: string;
  archetype: string;
  energy_level: EnergyLevel;
  pans_used: number;
  consumed_items: ConsumedEntry[];
  wasted_items: WastedEntry[];
  friction_note: string;
  prep_chain_created: string | null;
  is_low_spec_mode: boolean;
  est_meal_cost_usd: number;
  creator_zh?: string;
  creator_en?: string;
  total_minutes?: number;
}

interface CreatorInfo {
  creator_id: string;
  name_zh: string;
  name_en: string;
  channel_url: string;
  style_zh: string;
  style_en: string;
}

interface IngredientGroupInfo {
  group_id: IngredientGroupId;
  icon: string;
  name_zh: string;
  name_en: string;
}

interface DishFormatInfo {
  format_id: DishFormatId;
  name_zh: string;
  name_en: string;
}

interface BatchImportDraftRow {
  id: string;
  url: string;
  platform: 'bilibili' | 'youtube' | 'other';
  title: string;
  creator: string;
  ingredient_group: IngredientGroupId;
  dish_format: DishFormatId;
  core_ingredients_text: string;
  include: boolean;
}

interface IngredientInfo {
  zh: string;
  en: string;
  sub_zh: string;
  sub_en: string;
}

interface VideoRecipe {
  recipe_id: string;
  creator_id: string;
  creator_zh: string;
  creator_en: string;
  title_zh: string;
  title_en: string;
  ingredient_group?: IngredientGroupId;
  dish_format?: DishFormatId;
  cooking_method?: string;
  mood_tier: MoodTier;
  prep_minutes: number;
  cook_minutes: number;
  total_minutes: number;
  pans_required: number;
  knife_required: boolean;
  video_url: string;
  core_ingredients: string[];
  pantry_staples: string[];
  optional_ingredients: string[];
  steps_zh: string[];
  steps_en: string[];
  pitfall_zh: string;
  pitfall_en: string;
  default_tweak_zh: string;
  default_tweak_en: string;
  tags: string[];
  is_custom?: boolean;
}

interface MissingIngredientDetail {
  token: string;
  name_zh: string;
  name_en: string;
  sub_zh: string;
  sub_en: string;
}

interface ExpiringHit {
  token: string;
  name_zh: string;
  name_en: string;
  days_left: number | null;
  urgency: string;
}

interface RecipeFridgeMatch {
  tier: 'ready' | 'missing_one' | 'missing_many';
  badge_zh: string;
  badge_en: string;
  missing_count: number;
  matched_tokens: string[];
  missing_ingredients: MissingIngredientDetail[];
  expiring_hits: ExpiringHit[];
}

interface RankedVideoPick {
  recipe: VideoRecipe;
  match: RecipeFridgeMatch;
  score: number;
}

interface WhitelistMarketPrice {
  store: string;
  price_low: number;
  price_high: number;
  note?: string;
}

interface WhitelistSku {
  id: string;
  category: string;
  name_zh: string;
  name_en: string;
  unit: string;
  household_actual: {
    store: string;
    price: number | null;
    date: string;
    note?: string;
  } | null;
  market_prices: WhitelistMarketPrice[];
  best_buy_store: string;
  saving_tip?: string;
}

interface WhitelistPricesData {
  active_month: string;
  region: string;
  snapshots?: Array<{ month: string; skus: WhitelistSku[] }>;
  skus?: WhitelistSku[];
}

interface HomeLedgerReceiptItem {
  category: string;
  product_name_zh: string;
  product_name_en: string;
  raw_name: string;
  quantity: number;
  weight_lb: number;
  unit_price: number;
  unit_type: string;
  line_total: number;
  discount: number;
}

interface HomeLedgerReceipt {
  image_file: string;
  status: 'active' | 'cancelled_pair' | 'duplicate_merged' | 'special_excluded';
  scope: string;
  receipt_type: string;
  date: string;
  time: string;
  store_std: string;
  store_name: string;
  store_address_or_city: string;
  subtotal: number;
  tax: number;
  tip: number;
  total: number;
  total_savings: number;
  payment_method: string;
  notes: string;
  items: HomeLedgerReceiptItem[];
}

interface HomeLedgerPayload {
  month?: string;
  receipts?: HomeLedgerReceipt[];
}

interface KitchenConfig {
  household_name: string;
  region: string;
  currency: string;
  zero_thought_waterline: number;
  tier3_max_items: number;
  equipment: string[];
  preferred_stores: string[];
  takeout_baseline_usd: number;
}

interface WaterlineHistoryPoint {
  date: string;
  zero_thought_meals: number;
  waterline: number;
}

interface DemoBundle {
  meta: {
    seed: number;
    as_of_date: string;
    window: string;
    household: string;
    region: string;
  };
  kitchen_config: KitchenConfig;
  meal_blocks: MealBlock[];
  pantry_state: PantryState;
  meal_logs: MealLogEntry[];
  whitelist_prices: WhitelistPricesData;
  sample_live_receipt: HomeLedgerPayload;
  waterline_history: WaterlineHistoryPoint[];
  creators: CreatorInfo[];
  ingredient_groups: IngredientGroupInfo[];
  dish_formats: DishFormatInfo[];
  video_recipes: VideoRecipe[];
  ingredient_catalog: Record<string, IngredientInfo>;
  pantry_staples: string[];
  pantry_id_to_tokens: Record<string, string[]>;
  pantry_tag_to_tokens: Record<string, string[]>;
}

interface WaterlineStatus {
  zero_thought_meals_remaining: number;
  zero_thought_waterline: number;
  deficit: number;
  ok: boolean;
  status: 'healthy' | 'below_waterline';
}

interface Tier3Status {
  active_count: number;
  max_items: number;
  headroom: number;
  at_or_over_cap: boolean;
}

interface MatchedSlotInfo {
  slot_label_zh: string;
  slot_label_en: string;
  required: boolean;
  item_id: string;
  name_zh: string;
  name_en: string;
  tier: number;
  consume_servings: number;
  unit_cost_usd: number;
  urgency: string;
  days_left: number | null;
  is_prep_chain_base: boolean;
}

interface RankedMealPick {
  block_id: string;
  archetype: Archetype;
  name_zh: string;
  name_en: string;
  energy_level: EnergyLevel;
  prep_minutes: number;
  pans_required: number;
  knife_required: boolean;
  score: number;
  score_reasons: string[];
  est_meal_cost_usd: number;
  matched_items: MatchedSlotInfo[];
  rescue_items: MatchedSlotInfo[];
  prep_chain: PrepChainSpec | null;
  steps_summary_zh: string;
  steps_summary_en: string;
}

interface RestockItemRow {
  item_id: string;
  name_zh: string;
  name_en: string;
  tier: number;
  slot_role: SlotRole;
  stock_state: StockState;
  servings_remaining: number;
  priority: number;
  priority_label: string;
  best_buy_store: string;
  baseline_price_usd: number | null;
  price_unit: string;
  alt_store_note: string;
  saving_tip: string;
  unlocks_blocks_count: number;
}

interface RestockStoreGroup {
  store: string;
  count: number;
  est_total_usd: number;
  items: RestockItemRow[];
}

interface RestockChecklistResult {
  waterline: WaterlineStatus;
  total_needed_items: number;
  est_total_usd: number;
  items: RestockItemRow[];
  by_store: RestockStoreGroup[];
}

interface BridgeImportEvent {
  receipt_id: string;
  line_idx: number;
  date: string;
  store_std: string;
  item_id: string;
  name_en: string;
  name_zh: string;
  tier: number;
  servings_added: number;
  unit_cost_usd: number;
}

interface BridgeImportResult {
  ok: boolean;
  error?: string;
  added_items: number;
  skipped_duplicates: number;
  skipped_non_grocery: number;
  skipped_non_meal: number;
  tier3_cap_warnings: string[];
  applied_events: BridgeImportEvent[];
  waterline_before: number;
  waterline_after: number;
}

interface WakeLockSentinelLike {
  released?: boolean;
  release(): Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request(type: 'screen'): Promise<WakeLockSentinelLike>;
  };
}

interface PartnerMenuPayload {
  v: 1;
  l: Lang;
  m: string;
  p: number;
  r: string[];
  n?: string;
  f?: string;
}

interface AppContext {
  lang: Lang;
  activeTab: TabId;
  kitchenMode: KitchenMode;
  state: PantryState;
  blocks: MealBlock[];
  logs: MealLogEntry[];
  whitelist: WhitelistPricesData;
  config: KitchenConfig;
  sampleLiveReceipt: HomeLedgerPayload;
  waterlineHistory: WaterlineHistoryPoint[];
  creators: CreatorInfo[];
  ingredientGroups: IngredientGroupInfo[];
  dishFormats: DishFormatInfo[];
  builtinRecipes: VideoRecipe[];
  customRecipes: VideoRecipe[];
  favorites: Set<string>;
  folders: Record<UserFolderKey, Set<string>>;
  tweakNotes: Record<string, string>;
  ingredientCatalog: Record<string, IngredientInfo>;
  pantryStaples: Set<string>;
  pantryIdToTokens: Record<string, string[]>;
  pantryTagToTokens: Record<string, string[]>;
  mood: MoodTier;
  maxPans: 0 | 1 | 2;
  selectedIngredients: Set<string>;
  assumeStaples: boolean;
  videoSearch: string;
  videoFolderFilter: BookmarkFolderId;
  videoIngredientGroup: 'all' | IngredientGroupId;
  videoFormatFilter: 'all' | DishFormatId;
  videoCreatorFilter: string;
  videoMoodFilter: string;
  videoPanFilter: string;
  videoMatchFilter: string;
  showAddVideoForm: boolean;
  showBatchImportModal: boolean;
  batchImportRawText: string;
  batchImportDrafts: BatchImportDraftRow[];
  showAddFridgeForm: boolean;
  editingTweakId: string | null;
  cookingRecipeId: string | null;
  stoveRecipeId: string | null;
  stoveCheckedIngs: Set<string>;
  stoveCheckedSteps: Set<number>;
  wakeLockStatus: WakeLockStatus;
  timerSecondsLeft: number;
  timerRunning: boolean;
  storeFilter: string;
  lastBridgeResult: BridgeImportResult | null;
  partnerMenu: PartnerMenuPayload | null;
  onStateMutated: (toastMsg?: string) => void;
  navigateTab: (tab: TabId) => void;
  setLang: (lang: Lang) => void;
  enterBlankMode: () => void;
  loadSampleKitchen: () => void;
  openStoveMode: (recipeId: string) => void;
  closeStoveMode: () => void;
  toggleWakeLock: () => void;
  setTimerSeconds: (seconds: number) => void;
  toggleTimerRunning: () => void;
}
