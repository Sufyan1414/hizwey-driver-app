import { StyleSheet } from 'react-native';
import { COLORS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS } from '../constants';

export const globalStyles = StyleSheet.create({
  // Layout
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spaceBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  // Text
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  body: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
    lineHeight: 22,
  },
  caption: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },
  smallText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.text.disabled,
  },

  // Buttons
  button: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  buttonDisabled: {
    backgroundColor: COLORS.text.disabled,
  },
  buttonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  buttonOutlineText: {
    color: COLORS.primary,
  },

  // Cards
  card: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  cardElevated: {
    ...SHADOWS.md,
  },

  // Status indicators
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.round,
    alignSelf: 'flex-start',
  },
  statusBadgeOnline: {
    backgroundColor: COLORS.online + '20',
  },
  statusBadgeOffline: {
    backgroundColor: COLORS.offline + '20',
  },
  statusText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },

  // Order status
  orderStatusPending: {
    backgroundColor: COLORS.pending + '20',
    color: COLORS.pending,
  },
  orderStatusAssigned: {
    backgroundColor: COLORS.assigned + '20',
    color: COLORS.assigned,
  },
  orderStatusAccepted: {
    backgroundColor: COLORS.accepted + '20',
    color: COLORS.accepted,
  },
  orderStatusPickedUp: {
    backgroundColor: COLORS.picked_up + '20',
    color: COLORS.picked_up,
  },
  orderStatusInTransit: {
    backgroundColor: COLORS.in_transit + '20',
    color: COLORS.in_transit,
  },
  orderStatusDelivered: {
    backgroundColor: COLORS.delivered + '20',
    color: COLORS.delivered,
  },
  orderStatusCancelled: {
    backgroundColor: COLORS.cancelled + '20',
    color: COLORS.cancelled,
  },

  // Input fields
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.text.primary,
    backgroundColor: COLORS.background,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  inputLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },

  // Maps
  map: {
    flex: 1,
  },
  mapContainer: {
    flex: 1,
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
  },

  // List styles
  flatList: {
    flex: 1,
  },
  listItem: {
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  listItemLast: {
    borderBottomWidth: 0,
  },

  // Loading and empty states
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    marginTop: SPACING.sm,
    color: COLORS.text.secondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyIcon: {
    marginBottom: SPACING.md,
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.text.secondary,
    marginTop: SPACING.sm,
  },

  // Earnings
  earningsCard: {
    backgroundColor: COLORS.success + '10',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  earningsAmount: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.success,
  },
  earningsLabel: {
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    width: '90%',
    maxHeight: '80%',
  },

  // Notification styles
  notificationItem: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  notificationItemUnread: {
    backgroundColor: COLORS.primary + '10',
  },

  // Floating Action Button
  fab: {
    position: 'absolute',
    right: SPACING.lg,
    bottom: SPACING.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.md,
  },

  // Safe area
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: SPACING.md,
  },
  dividerHorizontal: {
    width: 1,
    backgroundColor: COLORS.divider,
    marginHorizontal: SPACING.md,
  },
});

// Utility function to create dynamic status styles
export const createStatusStyle = (status: string, type: 'order' | 'driver' = 'order') => {
  const baseStyles = [globalStyles.statusBadge];
  
  if (type === 'order') {
    const statusStyles = {
      pending: { backgroundColor: COLORS.pending + '20' },
      assigned: { backgroundColor: COLORS.assigned + '20' },
      accepted: { backgroundColor: COLORS.accepted + '20' },
      picked_up: { backgroundColor: COLORS.picked_up + '20' },
      in_transit: { backgroundColor: COLORS.in_transit + '20' },
      delivered: { backgroundColor: COLORS.delivered + '20' },
      cancelled: { backgroundColor: COLORS.cancelled + '20' },
    };
    
    return StyleSheet.flatten([...baseStyles, statusStyles[status as keyof typeof statusStyles]]);
  } else {
    const statusStyles = {
      online: { backgroundColor: COLORS.online + '20' },
      offline: { backgroundColor: COLORS.offline + '20' },
      busy: { backgroundColor: COLORS.busy + '20' },
      away: { backgroundColor: COLORS.away + '20' },
    };
    
    return StyleSheet.flatten([...baseStyles, statusStyles[status as keyof typeof statusStyles]]);
  }
};