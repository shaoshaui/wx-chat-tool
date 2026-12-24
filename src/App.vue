<script lang="ts">
import { startPrivacy } from '@/utils/privacy'
import { endVisit } from '@/utils/analytics'
import { loadCategoryVisibility } from '@/utils/gold-catalog'
// #ifdef MP-WEIXIN
import { ensureSession } from '@/utils/feature-api'
// #endif
export default {
  onLaunch() {
    startPrivacy()
    // #ifdef MP-WEIXIN
    // Guest tools remain available if the account service is offline.
    void ensureSession().catch(() => {})
    // #endif
  },
  onShow() { void loadCategoryVisibility() },
  onHide: endVisit,
}
</script>
<style lang="scss">
@import './styles/tokens.scss';
@import './styles/gold.scss';
@import './styles/sky-page.scss';
/* #ifdef H5 */
@import './pages/index/desktop-tools.scss';
/* #endif */
</style>
