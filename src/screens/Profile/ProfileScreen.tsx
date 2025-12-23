import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Switch,
  Image,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  useGetDriverProfileQuery,
  useUpdateDriverProfileMutation,
  useToggleDriverStatusMutation,
} from '../../store/slices/apiSlice';
import { setOnlineStatus, updatePreferences } from '../../store/slices/driverSlice';
import { updateNotificationSettings } from '../../store/slices/notificationSlice';
import { RootState } from '../../store';
import { globalStyles } from '../../styles/globalStyles';
import { 
  COLORS, 
  FONT_SIZES, 
  SPACING,
  SUCCESS_MESSAGES 
} from '../../constants';

const ProfileScreen: React.FC = () => {
  const dispatch = useDispatch();
  const [showEditModal, setShowEditModal] = useState(false);
  const [autoAcceptEnabled, setAutoAcceptEnabled] = useState(false);

  // Redux selectors
  const driverProfile = useSelector((state: RootState) => state.driver.profile);
  const isOnline = useSelector((state: RootState) => state.driver.isOnline);
  const preferences = useSelector((state: RootState) => state.driver.preferences);
  const notificationSettings = useSelector((state: RootState) => state.notifications.settings);

  // API hooks
  const { data: profileData, refetch } = useGetDriverProfileQuery();
  const [updateProfile] = useUpdateDriverProfileMutation();
  const [toggleStatus] = useToggleDriverStatusMutation();

  const handleStatusToggle = async () => {
    try {
      const newStatus = !isOnline;
      await toggleStatus({ isOnline: newStatus }).unwrap();
      dispatch(setOnlineStatus(newStatus));
    } catch (error) {
      Alert.alert('Error', 'Failed to update status. Please try again.');
    }
  };

  const handlePreferenceToggle = (key: string, value: boolean) => {
    dispatch(updatePreferences({ [key]: value }));
  };

  const handleNotificationToggle = (key: string, value: boolean) => {
    dispatch(updateNotificationSettings({ [key]: value }));
  };

  const handleAutoAcceptToggle = () => {
    setAutoAcceptEnabled(!autoAcceptEnabled);
    // This would be saved to backend
  };

  const renderProfileHeader = () => (
    <View style={styles.profileHeader}>
      <View style={styles.avatarContainer}>
        {driverProfile?.avatar ? (
          <Image source={{ uri: driverProfile.avatar }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Icon name="person" size={40} color={COLORS.text.inverse} />
          </View>
        )}
        <TouchableOpacity style={styles.editAvatarButton}>
          <Icon name="camera-alt" size={16} color={COLORS.text.inverse} />
        </TouchableOpacity>
      </View>
      
      <Text style={styles.driverName}>{driverProfile?.name || 'Driver Name'}</Text>
      <Text style={styles.driverEmail}>{driverProfile?.email || 'driver@example.com'}</Text>
      
      <View style={styles.ratingContainer}>
        <Icon name="star" size={16} color={COLORS.warning} />
        <Text style={styles.ratingText}>{driverProfile?.rating?.toFixed(1) || '0.0'}</Text>
        <Text style={styles.deliveriesText}>
          {driverProfile?.totalDeliveries || 0} deliveries
        </Text>
      </View>
    </View>
  );

  const renderStatusCard = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Status</Text>
      <View style={styles.statusContainer}>
        <View style={styles.statusInfo}>
          <View style={[
            styles.statusIndicator,
            { backgroundColor: isOnline ? COLORS.success : COLORS.text.disabled }
          ]} />
          <Text style={styles.statusText}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>
        <Switch
          value={isOnline}
          onValueChange={handleStatusToggle}
          trackColor={{ false: COLORS.border, true: COLORS.success + '40' }}
          thumbColor={isOnline ? COLORS.success : COLORS.text.disabled}
        />
      </View>
    </View>
  );

  const renderStatsCard = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Performance</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{driverProfile?.totalDeliveries || 0}</Text>
          <Text style={styles.statLabel}>Total Deliveries</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{driverProfile?.rating?.toFixed(1) || '0.0'}</Text>
          <Text style={styles.statLabel}>Average Rating</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>95%</Text>
          <Text style={styles.statLabel}>On-Time Rate</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>$1,234</Text>
          <Text style={styles.statLabel}>This Month</Text>
        </View>
      </View>
    </View>
  );

  const renderVehicleInfo = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Vehicle Information</Text>
      <View style={styles.vehicleInfo}>
        <Text style={styles.vehicleText}>
          {driverProfile?.vehicleInfo?.year} {driverProfile?.vehicleInfo?.make} {driverProfile?.vehicleInfo?.model}
        </Text>
        <Text style={styles.vehicleText}>
          {driverProfile?.vehicleInfo?.color} • {driverProfile?.vehicleInfo?.plateNumber}
        </Text>
      </View>
      <TouchableOpacity style={styles.editButton}>
        <Icon name="edit" size={16} color={COLORS.primary} />
        <Text style={styles.editButtonText}>Edit Vehicle Info</Text>
      </TouchableOpacity>
    </View>
  );

  const renderPreferences = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>App Preferences</Text>
      
      <View style={styles.preferenceItem}>
        <View style={styles.preferenceInfo}>
          <Icon name="autorenew" size={20} color={COLORS.text.primary} />
          <View style={styles.preferenceText}>
            <Text style={styles.preferenceTitle}>Auto-Accept Orders</Text>
            <Text style={styles.preferenceDescription}>
              Automatically accept orders within your preferences
            </Text>
          </View>
        </View>
        <Switch
          value={autoAcceptEnabled}
          onValueChange={handleAutoAcceptToggle}
          trackColor={{ false: COLORS.border, true: COLORS.primary + '40' }}
          thumbColor={autoAcceptEnabled ? COLORS.primary : COLORS.text.disabled}
        />
      </View>

      <View style={styles.preferenceItem}>
        <View style={styles.preferenceInfo}>
          <Icon name="notifications" size={20} color={COLORS.text.primary} />
          <View style={styles.preferenceText}>
            <Text style={styles.preferenceTitle}>Push Notifications</Text>
            <Text style={styles.preferenceDescription}>
              Receive notifications for orders and updates
            </Text>
          </View>
        </View>
        <Switch
          value={notificationSettings.orderNotifications}
          onValueChange={(value) => handleNotificationToggle('orderNotifications', value)}
          trackColor={{ false: COLORS.border, true: COLORS.primary + '40' }}
          thumbColor={notificationSettings.orderNotifications ? COLORS.primary : COLORS.text.disabled}
        />
      </View>

      <View style={styles.preferenceItem}>
        <View style={styles.preferenceInfo}>
          <Icon name="volume-up" size={20} color={COLORS.text.primary} />
          <View style={styles.preferenceText}>
            <Text style={styles.preferenceTitle}>Sound</Text>
            <Text style={styles.preferenceDescription}>
              Play notification sounds
            </Text>
          </View>
        </View>
        <Switch
          value={notificationSettings.soundEnabled}
          onValueChange={(value) => handleNotificationToggle('soundEnabled', value)}
          trackColor={{ false: COLORS.border, true: COLORS.primary + '40' }}
          thumbColor={notificationSettings.soundEnabled ? COLORS.primary : COLORS.text.disabled}
        />
      </View>

      <View style={styles.preferenceItem}>
        <View style={styles.preferenceInfo}>
          <Icon name="vibration" size={20} color={COLORS.text.primary} />
          <View style={styles.preferenceText}>
            <Text style={styles.preferenceTitle}>Vibration</Text>
            <Text style={styles.preferenceDescription}>
              Vibrate for notifications
            </Text>
          </View>
        </View>
        <Switch
          value={notificationSettings.vibrationEnabled}
          onValueChange={(value) => handleNotificationToggle('vibrationEnabled', value)}
          trackColor={{ false: COLORS.border, true: COLORS.primary + '40' }}
          thumbColor={notificationSettings.vibrationEnabled ? COLORS.primary : COLORS.text.disabled}
        />
      </View>
    </View>
  );

  const renderMenuItems = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>More Options</Text>
      
      <TouchableOpacity style={styles.menuItem}>
        <Icon name="help-outline" size={20} color={COLORS.text.primary} />
        <Text style={styles.menuItemText}>Help & FAQ</Text>
        <Icon name="chevron-right" size={20} color={COLORS.text.secondary} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.menuItem}>
        <Icon name="privacy-tip" size={20} color={COLORS.text.primary} />
        <Text style={styles.menuItemText}>Privacy Policy</Text>
        <Icon name="chevron-right" size={20} color={COLORS.text.secondary} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.menuItem}>
        <Icon name="article" size={20} color={COLORS.text.primary} />
        <Text style={styles.menuItemText}>Terms of Service</Text>
        <Icon name="chevron-right" size={20} color={COLORS.text.secondary} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.menuItem}>
        <Icon name="info-outline" size={20} color={COLORS.text.primary} />
        <Text style={styles.menuItemText}>About</Text>
        <Icon name="chevron-right" size={20} color={COLORS.text.secondary} />
      </TouchableOpacity>

      <TouchableOpacity 
        style={[styles.menuItem, styles.logoutItem]}
        onPress={() => {
          Alert.alert(
            'Logout',
            'Are you sure you want to logout?',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Logout', style: 'destructive', onPress: () => {/* Handle logout */} }
            ]
          );
        }}
      >
        <Icon name="exit-to-app" size={20} color={COLORS.error} />
        <Text style={[styles.menuItemText, styles.logoutText]}>Logout</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ScrollView style={globalStyles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <View style={styles.content}>
        {renderProfileHeader()}
        {renderStatusCard()}
        {renderStatsCard()}
        {renderVehicleInfo()}
        {renderPreferences()}
        {renderMenuItems()}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text.inverse,
  },
  content: {
    padding: SPACING.md,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: SPACING.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverName: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  driverEmail: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
    marginBottom: SPACING.sm,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginLeft: SPACING.xs,
    marginRight: SPACING.md,
  },
  deliveriesText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: SPACING.sm,
  },
  statusText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  statValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  vehicleInfo: {
    marginBottom: SPACING.md,
  },
  vehicleText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.primary + '20',
    borderRadius: 8,
  },
  editButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    marginLeft: SPACING.xs,
    fontWeight: '500',
  },
  preferenceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border + '40',
  },
  preferenceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  preferenceText: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  preferenceTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.text.primary,
    marginBottom: 2,
  },
  preferenceDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border + '40',
  },
  menuItemText: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text.primary,
    marginLeft: SPACING.md,
  },
  logoutItem: {
    borderBottomWidth: 0,
  },
  logoutText: {
    color: COLORS.error,
  },
});

export default ProfileScreen;