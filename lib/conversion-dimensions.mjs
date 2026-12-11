export const channels = ['direct','paid','email','social','organic_search','campaign_other','referral'];
export const devices = ['mobile','desktop'];
export const skus = ['antiscar','biorna-c','unspecified'];
export const packs = ['2','8','24','unspecified'];
export const select = (value, allowed, fallback = 'unspecified') => allowed.includes(value) ? value : fallback;
