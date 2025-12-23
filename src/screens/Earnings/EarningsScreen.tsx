import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  Dimensions,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LineChart } from 'react-native-chart-kit';
import {
  useGetEarningsQuery,
  useGetEarningsHistoryQuery,
  useGetWalletQuery,
  useRequestPayoutMutation,
  useGetPayoutHistoryQuery,
} from '../../store/slices/apiSlice';
import { RootState } from '../../store';
import { globalStyles } from '../../styles/globalStyles';
import { 
  COLORS, 
  FONT_SIZES, 
  SPACING,
  EARNINGS_CONFIG 
} from '../../constants';
import { Transaction } from '../../types';

const { width } = Dimensions.get('window');

const EarningsScreen: React.FC = () => {
  const dispatch = useDispatch();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'week' | 'month'>('today');
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');

  // Redux selectors
  const driverProfile = useSelector((state: RootState) => state.driver.profile);

  // API hooks
  const { data: earningsData, refetch: refetchEarnings } = useGetEarningsQuery(
    { period: selectedPeriod },
    { pollingInterval: 60000 } // Poll every minute
  );
  const { data: walletData } = useGetWalletQuery();
  const { data: earningsHistory } = useGetEarningsHistoryQuery({ page: 1, limit: 20 });
  const { data: payoutHistory } = useGetPayoutHistoryQuery({ page: 1, limit: 20 });
  const [requestPayout] = useRequestPayoutMutation();

  useEffect(() => {
    // Auto-refresh earnings every minute when screen is focused
    const interval = setInterval(() => {
      refetchEarnings();
    }, 60000);

    return () => clearInterval(interval);
  }, [selectedPeriod]);

  const handlePayoutRequest = async () => {
    const amount = parseFloat(payoutAmount);
    
    if (!amount || amount < EARNINGS_CONFIG.minimumPayoutAmount) {
      Alert.alert('Invalid Amount', `Minimum payout amount is $${EARNINGS_CONFIG.minimumPayoutAmount}`);
      return;
    }

    if (amount > (walletData?.balance || 0)) {
      Alert.alert('Insufficient Balance', 'Payout amount exceeds available balance');
      return;
    }

    try {
      await requestPayout({
        amount,
        payoutMethodId: 'default', // This would be selected from available methods
        notes: 'Driver payout request',
      }).unwrap();

      setShowPayoutModal(false);
      setPayoutAmount('');
      
      Alert.alert('Success', 'Payout request submitted successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to process payout request. Please try again.');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchEarnings(),
        // Add other refresh calls
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const renderPeriodSelector = () => (
    <View style={styles.periodSelector}>
      {(['today', 'week', 'month'] as const).map((period) => (
        <TouchableOpacity
          key={period}
          style={[styles.periodButton, selectedPeriod === period && styles.periodButtonActive]}
          onPress={() => setSelectedPeriod(period)}
        >
          <Text style={[
            styles.periodButtonText,
            selectedPeriod === period && styles.periodButtonTextActive
          ]}>
            {period.charAt(0).toUpperCase() + period.slice(1)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderEarningsSummary = () => {
    if (!earningsData) return null;

    const summary = {
      today: {
        earnings: earningsData.today || 0,
        deliveries: 0, // This would come from API
        onlineTime: '4h 30m', // This would be calculated
      },
      week: {
        earnings: earningsData.week || 0,
        deliveries: 0,
        onlineTime: '28h 45m',
      },
      month: {
        earnings: earningsData.month || 0,
        deliveries: 0,
        onlineTime: '120h 15m',
      },
    };

    const currentSummary = summary[selectedPeriod];

    return (
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>
          {selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Summary
        </Text>
        
        <View style={styles.summaryStats}>
          <View style={styles.summaryStat}>
            <Text style={styles.summaryValue}>${currentSummary.earnings.toFixed(2)}</Text>
            <Text style={styles.summaryLabel}>Earnings</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryStat}>
            <Text style={styles.summaryValue}>{currentSummary.deliveries}</Text>
            <Text style={styles.summaryLabel}>Deliveries</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryStat}>
            <Text style={styles.summaryValue}>{currentSummary.onlineTime}</Text>
            <Text style={styles.summaryLabel}>Online Time</Text>
          </View>
        </View>

        <View style={styles.earningsChart}>
          <Text style={styles.chartTitle}>Earnings Trend</Text>
          {/* This would show a chart with actual earnings data */}
          <View style={styles.chartPlaceholder}>
            <Icon name="trending-up" size={48} color={COLORS.primary} />
            <Text style={styles.chartPlaceholderText}>Chart visualization</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderWalletCard = () => {
    const balance = walletData?.balance || 0;
    const pendingAmount = walletData?.pendingAmount || 0;

    return (
      <View style={styles.walletCard}>
        <View style={styles.walletHeader}>
          <Text style={styles.walletTitle}>Wallet Balance</Text>
          <TouchableOpacity
            style={styles.payoutButton}
            onPress={() => setShowPayoutModal(true)}
          >
            <Text style={styles.payoutButtonText}>Request Payout</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.balanceContainer}>
          <Text style={styles.balanceAmount}>${balance.toFixed(2)}</Text>
          <Text style={styles.balanceLabel}>Available Balance</Text>
        </View>

        {pendingAmount > 0 && (
          <View style={styles.pendingContainer}>
            <Icon name="schedule" size={16} color={COLORS.warning} />
            <Text style={styles.pendingText}>
              ${pendingAmount.toFixed(2)} pending payout
            </Text>
          </View>
        )}

        <View style={styles.walletStats}>
          <View style={styles.walletStat}>
            <Text style={styles.walletStatValue}>
              ${(balance + pendingAmount).toFixed(2)}
            </Text>
            <Text style={styles.walletStatLabel}>Total Earnings</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderEarningsHistory = () => {
    if (!earningsHistory?.data?.length) return null;

    return (
      <View style={styles.historyCard}>
        <Text style={styles.historyTitle}>Recent Earnings</Text>
        {earningsHistory.data.slice(0, 5).map((transaction: Transaction) => (
          <View key={transaction.id} style={styles.transactionItem}>
            <View style={styles.transactionInfo}>
              <Text style={styles.transactionDescription}>{transaction.description}</Text>
              <Text style={styles.transactionDate}>
                {new Date(transaction.timestamp).toLocaleDateString()}
              </Text>
            </View>
            <Text style={[
              styles.transactionAmount,
              transaction.type === 'earning' ? styles.earningAmount : styles.payoutAmount
            ]}>
              {transaction.type === 'earning' ? '+' : '-'}${Math.abs(transaction.amount).toFixed(2)}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  const renderPayoutHistory = () => {
    if (!payoutHistory?.data?.length) return null;

    return (
      <View style={styles.historyCard}>
        <Text style={styles.historyTitle}>Payout History</Text>
        {payoutHistory.data.slice(0, 3).map((transaction: Transaction) => (
          <View key={transaction.id} style={styles.transactionItem}>
            <View style={styles.transactionInfo}>
              <Text style={styles.transactionDescription}>{transaction.description}</Text>
              <Text style={styles.transactionDate}>
                {new Date(transaction.timestamp).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.transactionStatus}>
              <Text style={[
                styles.transactionAmount,
                styles.payoutAmount
              ]}>
                -${Math.abs(transaction.amount).toFixed(2)}
              </Text>
              <Text style={[
                styles.transactionStatusText,
                getStatusStyle(transaction.status)
              ]}>
                {transaction.status.toUpperCase()}
              </Text>
            </View>
          </View>
        ))}
      </View>
    );
  };

  const getStatusStyle = (status: string) => {
    const statusStyles = {
      pending: styles.statusPending,
      completed: styles.statusCompleted,
      failed: styles.statusFailed,
    };
    return statusStyles[status as keyof typeof statusStyles] || styles.statusPending;
  };

  const renderPayoutModal = () => (
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <Text style={styles.modalTitle}>Request Payout</Text>
        
        <View style={styles.payoutInfo}>
          <Text style={styles.payoutInfoText}>
            Available Balance: ${(walletData?.balance || 0).toFixed(2)}
          </Text>
          <Text style={styles.payoutInfoText}>
            Minimum Amount: ${EARNINGS_CONFIG.minimumPayoutAmount}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.quickAmountButton}
          onPress={() => setPayoutAmount(((walletData?.balance || 0) / 2).toFixed(2))}
        >
          <Text style={styles.quickAmountButtonText}>Half Balance</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickAmountButton}
          onPress={() => setPayoutAmount((walletData?.balance || 0).toFixed(2))}
        >
          <Text style={styles.quickAmountButtonText}>Full Balance</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.payoutConfirmButton,
            !payoutAmount && styles.disabledButton
          ]}
          onPress={handlePayoutRequest}
          disabled={!payoutAmount}
        >
          <Text style={styles.payoutConfirmButtonText}>Request Payout</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => {
            setShowPayoutModal(false);
            setPayoutAmount('');
          }}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ScrollView 
      style={globalStyles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={[COLORS.primary]}
          tintColor={COLORS.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Earnings</Text>
        <Text style={styles.headerSubtitle}>
          Track your daily earnings and payouts
        </Text>
      </View>

      <View style={styles.content}>
        {renderPeriodSelector()}
        {renderEarningsSummary()}
        {renderWalletCard()}
        {renderEarningsHistory()}
        {renderPayoutHistory()}
      </View>

      {showPayoutModal && renderPayoutModal()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text.inverse,
    marginBottom: SPACING.xs,
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.inverse + 'CC',
  },
  content: {
    padding: SPACING.md,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: SPACING.md,
  },
  periodButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
    alignItems: 'center',
  },
  periodButtonActive: {
    backgroundColor: COLORS.primary,
  },
  periodButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
    fontWeight: '500',
  },
  periodButtonTextActive: {
    color: COLORS.text.inverse,
    fontWeight: '600',
  },
  summaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  summaryTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  summaryStat: {
    alignItems: 'center',
    flex: 1,
  },
  summaryValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  summaryLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.border,
  },
  earningsChart: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  chartTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  chartPlaceholder: {
    height: 120,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chartPlaceholderText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    marginTop: SPACING.sm,
  },
  walletCard: {
    backgroundColor: COLORS.success + '10',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.success + '30',
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  walletTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  payoutButton: {
    backgroundColor: COLORS.success,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 8,
  },
  payoutButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  balanceContainer: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  balanceAmount: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.success,
    marginBottom: SPACING.xs,
  },
  balanceLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
  },
  pendingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warning + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 8,
    marginBottom: SPACING.md,
  },
  pendingText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.warning,
    marginLeft: SPACING.xs,
  },
  walletStats: {
    borderTopWidth: 1,
    borderTopColor: COLORS.success + '30',
    paddingTop: SPACING.md,
  },
  walletStat: {
    alignItems: 'center',
  },
  walletStatValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  walletStatLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },
  historyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  historyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border + '40',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.primary,
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },
  transactionAmount: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  earningAmount: {
    color: COLORS.success,
  },
  payoutAmount: {
    color: COLORS.text.secondary,
  },
  transactionStatus: {
    alignItems: 'flex-end',
  },
  transactionStatusText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    marginTop: 4,
  },
  statusPending: {
    color: COLORS.warning,
  },
  statusCompleted: {
    color: COLORS.success,
  },
  statusFailed: {
    color: COLORS.error,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: SPACING.xl,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  payoutInfo: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 8,
    marginBottom: SPACING.md,
  },
  payoutInfoText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  quickAmountButton: {
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  quickAmountButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
  },
  payoutConfirmButton: {
    backgroundColor: COLORS.success,
    paddingVertical: SPACING.md,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  disabledButton: {
    backgroundColor: COLORS.text.disabled,
  },
  payoutConfirmButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  cancelButton: {
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
  },
});

export default EarningsScreen;