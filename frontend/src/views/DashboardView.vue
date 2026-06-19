<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import MemberSelect from '../components/MemberSelect.vue'
import MetricCard from '../components/MetricCard.vue'
import StatusBanner from '../components/StatusBanner.vue'
import { useLoyaltyData } from '../stores/useLoyaltyData'
import { TRANSACTION_TYPES, getTransactionTypeInfo } from '../api/loyalty'

const { state, refreshAll, earnPoints } = useLoyaltyData()
const form = reactive({ member_id: '', amount: 38, rule_id: '' })
const selectedTypes = ref([])

const filteredTransactions = computed(() => {
  if (selectedTypes.value.length === 0) {
    return state.transactions
  }
  return state.transactions.filter((tx) => selectedTypes.value.includes(tx.type))
})

function toggleType(typeValue) {
  const index = selectedTypes.value.indexOf(typeValue)
  if (index === -1) {
    selectedTypes.value.push(typeValue)
  } else {
    selectedTypes.value.splice(index, 1)
  }
}

function clearFilter() {
  selectedTypes.value = []
}

onMounted(async () => {
  await refreshAll()
  if (state.members[0]) form.member_id = state.members[0].id
  if (state.rules[0]) form.rule_id = state.rules[0].id
})

async function submitEarn() {
  await earnPoints({
    member_id: Number(form.member_id),
    amount: Number(form.amount),
    rule_id: Number(form.rule_id)
  })
}
</script>

<template>
  <section class="view-stack">
    <div class="section-header">
      <div>
        <p class="eyebrow">Loyalty Desk</p>
        <h2>积分工作台</h2>
      </div>
      <StatusBanner :error="state.error" :notice="state.notice" :loading="state.loading" />
    </div>

    <div class="metrics-grid">
      <MetricCard label="会员数" :value="state.dashboard?.members_count || 0" hint="已登记会员" />
      <MetricCard label="积分池" :value="state.dashboard?.total_points || 0" hint="当前可用积分" />
      <MetricCard label="礼品" :value="state.dashboard?.gifts_count || 0" hint="可兑换项目" />
      <MetricCard label="礼券" :value="state.dashboard?.active_vouchers || 0" hint="未使用生日券" />
    </div>

    <div class="two-column">
      <form class="panel" @submit.prevent="submitEarn">
        <h3>消费入账</h3>
        <label>
          会员
          <MemberSelect v-model="form.member_id" :members="state.members" />
        </label>
        <label>
          消费金额
          <input v-model.number="form.amount" min="1" step="0.01" type="number" />
        </label>
        <label>
          积分规则
          <select v-model.number="form.rule_id">
            <option v-for="rule in state.rules" :key="rule.id" :value="rule.id">
              {{ rule.name }} · x{{ rule.multiplier }}
            </option>
          </select>
        </label>
        <button class="primary-button" type="submit">确认入账</button>
      </form>

      <section class="panel">
        <div class="panel-header">
          <h3>积分流水</h3>
          <button v-if="selectedTypes.length > 0" class="clear-filter-btn" @click="clearFilter">
            清除筛选
          </button>
        </div>
        <div class="type-filters">
          <button
            v-for="type in TRANSACTION_TYPES"
            :key="type.value"
            :class="['type-tag', { active: selectedTypes.includes(type.value) }]"
            :style="{ '--tag-color': type.color }"
            type="button"
            @click="toggleType(type.value)"
          >
            {{ type.label }}
          </button>
        </div>
        <div class="list-table">
          <div v-for="tx in filteredTransactions" :key="tx.id" class="list-row">
            <div class="tx-info">
              <span class="tx-type" :style="{ color: getTransactionTypeInfo(tx.type).color }">
                {{ getTransactionTypeInfo(tx.type).label }}
              </span>
              <strong>{{ tx.member_name }}</strong>
              <span>{{ tx.note }}</span>
              <small>{{ tx.created_at }}</small>
            </div>
            <b :class="{ negative: tx.points < 0 }">
              {{ tx.points > 0 ? '+' : '' }}{{ tx.points }}
            </b>
          </div>
          <div v-if="filteredTransactions.length === 0" class="empty-state">
            暂无流水记录
          </div>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped>
.panel-header {
  align-items: center;
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
}

.panel-header h3 {
  margin: 0;
}

.clear-filter-btn {
  background: none;
  border: 1px solid #d9cbbb;
  border-radius: 6px;
  color: #6c6258;
  font-size: 13px;
  padding: 5px 10px;
}

.clear-filter-btn:hover {
  background: #f5efe6;
}

.type-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.type-tag {
  background: #f5efe6;
  border: 1px solid #e6dccd;
  border-radius: 20px;
  color: #6c6258;
  font-size: 13px;
  font-weight: 600;
  padding: 6px 14px;
  transition: all 0.2s;
}

.type-tag:hover {
  background: #ece4d7;
}

.type-tag.active {
  background: var(--tag-color);
  border-color: var(--tag-color);
  color: #fff;
}

.tx-info {
  display: grid;
  gap: 3px;
}

.tx-type {
  font-size: 12px;
  font-weight: 700;
}

.list-row small {
  color: #a09488;
  font-size: 12px;
}

.empty-state {
  color: #a09488;
  padding: 32px;
  text-align: center;
}
</style>
