import avatarCustomerProfile from './images/avatar_customer_profile_1796808873332.jpg';
import avatarShopOwner from './images/avatar_shop_owner_1796808874131.jpg';
import bakeryCroissantsDonuts from './images/bakery_croissants_donuts_1796819448161.jpg';
import bannerPatisserieShop from './images/banner_patisserie_shop_1796808874518.jpg';
import browniesFudgeWalnut from './images/brownies_fudge_walnut_1796812299009.jpg';
import cakeBelgianTruffle from './images/cake_belgian_truffle_1796808873786.jpg';
import cakeBlackForest from './images/cake_black_forest_1796812298054.jpg';
import cakeFreshMango from './images/cake_fresh_mango_1796812301401.jpg';
import cakeRedVelvet from './images/cake_red_velvet_1796808875584.jpg';
import chocolatesPralineHamper from './images/chocolates_praline_hamper_1796812298138.jpg';
import cupcakesGourmetBox from './images/cupcakes_gourmet_box_1796812297606.jpg';
import partyBirthdayCapsHats from './images/party_birthday_caps_hats_1796819446736.jpg';
import partyBirthdayCombo from './images/party_birthday_combo_1796812298381.jpg';
import partyCandlesSparklers from './images/party_candles_sparklers_1796819446214.jpg';
import partyDecorBalloonsBanner from './images/party_decor_balloons_banner_1796819448902.jpg';
import partySnowSprayConfetti from './images/party_snow_spray_confetti_1796819447923.jpg';
import pastryAssortedSlices from './images/pastry_assorted_slices_1796819446279.jpg';

export const APP_IMAGES = {
  avatarCustomerProfile,
  avatarShopOwner,
  bakeryCroissantsDonuts,
  bannerPatisserieShop,
  browniesFudgeWalnut,
  cakeBelgianTruffle,
  cakeBlackForest,
  cakeFreshMango,
  cakeRedVelvet,
  chocolatesPralineHamper,
  cupcakesGourmetBox,
  partyBirthdayCapsHats,
  partyBirthdayCombo,
  partyCandlesSparklers,
  partyDecorBalloonsBanner,
  partySnowSprayConfetti,
  pastryAssortedSlices,
} as const;

const FILENAME_TO_ASSET: Record<string, string> = {
  'avatar_customer_profile_1796808873332.jpg': avatarCustomerProfile,
  'avatar_shop_owner_1796808874131.jpg': avatarShopOwner,
  'bakery_croissants_donuts_1796819448161.jpg': bakeryCroissantsDonuts,
  'banner_patisserie_shop_1796808874518.jpg': bannerPatisserieShop,
  'brownies_fudge_walnut_1796812299009.jpg': browniesFudgeWalnut,
  'cake_belgian_truffle_1796808873786.jpg': cakeBelgianTruffle,
  'cake_black_forest_1796812298054.jpg': cakeBlackForest,
  'cake_fresh_mango_1796812301401.jpg': cakeFreshMango,
  'cake_red_velvet_1796808875584.jpg': cakeRedVelvet,
  'chocolates_praline_hamper_1796812298138.jpg': chocolatesPralineHamper,
  'cupcakes_gourmet_box_1796812297606.jpg': cupcakesGourmetBox,
  'party_birthday_caps_hats_1796819446736.jpg': partyBirthdayCapsHats,
  'party_birthday_combo_1796812298381.jpg': partyBirthdayCombo,
  'party_candles_sparklers_1796819446214.jpg': partyCandlesSparklers,
  'party_decor_balloons_banner_1796819448902.jpg': partyDecorBalloonsBanner,
  'party_snow_spray_confetti_1796819447923.jpg': partySnowSprayConfetti,
  'pastry_assorted_slices_1796819446279.jpg': pastryAssortedSlices,
};

/**
 * Resolves both Vite-bundled URLs and any legacy `/src/assets/images/...` paths
 * (for example, paths previously persisted in localStorage) to the bundled asset URL.
 */
export function resolveAssetUrl(url?: string): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  const match = url.match(/assets\/images\/([^/?#]+)$/);
  if (match && FILENAME_TO_ASSET[match[1]]) {
    return FILENAME_TO_ASSET[match[1]];
  }
  return url;
}
