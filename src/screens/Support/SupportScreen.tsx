import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  useCreateSupportTicketMutation,
  useGetSupportTicketsQuery,
  useReplyToSupportTicketMutation,
} from '../../store/slices/apiSlice';
import { addSupportTicket, addSupportMessage } from '../../store/slices/notificationSlice';
import { RootState } from '../../store';
import { globalStyles } from '../../styles/globalStyles';
import { 
  COLORS, 
  FONT_SIZES, 
  SPACING,
  SUPPORT_CONFIG 
} from '../../constants';
import { SupportTicket, SupportCategory, SupportPriority } from '../../types';

const SupportScreen: React.FC = () => {
  const dispatch = useDispatch();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [newMessage, setNewMessage] = useState('');

  // Form state
  const [category, setCategory] = useState<SupportCategory>('technical');
  const [priority, setPriority] = useState<SupportPriority>('medium');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // Redux selectors
  const supportTickets = useSelector((state: RootState) => state.notifications.supportTickets);

  // API hooks
  const { data: ticketsData, refetch } = useGetSupportTicketsQuery();
  const [createTicket] = useCreateSupportTicketMutation();
  const [replyToTicket] = useReplyToSupportTicketMutation();

  const handleCreateTicket = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    try {
      const ticketData = {
        category,
        priority,
        title: title.trim(),
        description: description.trim(),
      };

      const newTicket = await createTicket(ticketData).unwrap();
      
      // Update local state
      dispatch(addSupportTicket(newTicket));
      
      // Reset form
      setTitle('');
      setDescription('');
      setCategory('technical');
      setPriority('medium');
      setShowCreateModal(false);

      Alert.alert('Success', 'Support ticket created successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to create support ticket. Please try again.');
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedTicket) return;

    try {
      const updatedTicket = await replyToTicket({
        ticketId: selectedTicket.id,
        message: newMessage.trim(),
      }).unwrap();

      // Update local state
      dispatch(addSupportMessage({ 
        ticketId: selectedTicket.id, 
        message: updatedTicket.messages[updatedTicket.messages.length - 1] 
      }));
      
      setNewMessage('');
    } catch (error) {
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }
  };

  const openChat = (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setShowChatModal(true);
  };

  const getPriorityColor = (ticketPriority: SupportPriority) => {
    const colors = {
      low: COLORS.info,
      medium: COLORS.warning,
      high: COLORS.error,
      urgent: COLORS.error,
    };
    return colors[ticketPriority];
  };

  const getStatusColor = (status: string) => {
    const colors = {
      open: COLORS.warning,
      in_progress: COLORS.primary,
      resolved: COLORS.success,
      closed: COLORS.text.disabled,
    };
    return colors[status as keyof typeof colors] || COLORS.text.secondary;
  };

  const renderCreateTicketModal = () => (
    <Modal visible={showCreateModal} animationType="slide">
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Create Support Ticket</Text>
          <TouchableOpacity onPress={() => setShowCreateModal(false)}>
            <Icon name="close" size={24} color={COLORS.text.secondary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {/* Category Selection */}
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Category *</Text>
            <View style={styles.categoryContainer}>
              {(['technical', 'payment', 'customer_issue', 'vehicle', 'account', 'other'] as SupportCategory[]).map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.categoryButton, category === cat && styles.categoryButtonActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[
                    styles.categoryButtonText,
                    category === cat && styles.categoryButtonTextActive
                  ]}>
                    {cat.replace('_', ' ').toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Priority Selection */}
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Priority *</Text>
            <View style={styles.priorityContainer}>
              {(['low', 'medium', 'high', 'urgent'] as SupportPriority[]).map((prio) => (
                <TouchableOpacity
                  key={prio}
                  style={[
                    styles.priorityButton,
                    priority === prio && styles.priorityButtonActive,
                    { borderColor: getPriorityColor(prio) }
                  ]}
                  onPress={() => setPriority(prio)}
                >
                  <Text style={[
                    styles.priorityButtonText,
                    priority === prio && { color: COLORS.text.inverse },
                    priority !== prio && { color: getPriorityColor(prio) }
                  ]}>
                    {prio.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Title Input */}
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Title *</Text>
            <TextInput
              style={styles.textInput}
              value={title}
              onChangeText={setTitle}
              placeholder="Brief description of your issue"
              maxLength={100}
            />
          </View>

          {/* Description Input */}
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Description *</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Please provide detailed information about your issue"
              multiline
              numberOfLines={4}
              maxLength={1000}
            />
          </View>

          {/* Create Button */}
          <TouchableOpacity
            style={[
              styles.createButton,
              (!title.trim() || !description.trim()) && styles.disabledButton
            ]}
            onPress={handleCreateTicket}
            disabled={!title.trim() || !description.trim()}
          >
            <Text style={styles.createButtonText}>Create Ticket</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );

  const renderChatModal = () => (
    <Modal visible={showChatModal} animationType="slide">
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowChatModal(false)}>
            <Icon name="arrow-back" size={24} color={COLORS.text.primary} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>
            {selectedTicket?.title}
          </Text>
          <View style={styles.ticketStatus}>
            <View style={[
              styles.statusIndicator,
              { backgroundColor: getStatusColor(selectedTicket?.status || 'open') }
            ]} />
            <Text style={styles.ticketStatusText}>
              {(selectedTicket?.status || '').toUpperCase()}
            </Text>
          </View>
        </View>

        <ScrollView style={styles.chatContainer}>
          {selectedTicket?.messages.map((message) => (
            <View key={message.id} style={[
              styles.messageContainer,
              message.senderType === 'driver' ? styles.driverMessage : styles.supportMessage
            ]}>
              <View style={[
                styles.messageBubble,
                message.senderType === 'driver' ? styles.driverBubble : styles.supportBubble
              ]}>
                <Text style={styles.messageText}>{message.message}</Text>
                <Text style={styles.messageTime}>
                  {new Date(message.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={styles.chatInputContainer}>
          <TextInput
            style={styles.chatInput}
            value={newMessage}
            onChangeText={setNewMessage}
            placeholder="Type your message..."
            multiline
          />
          <TouchableOpacity
            style={[styles.sendButton, !newMessage.trim() && styles.disabledButton]}
            onPress={handleSendMessage}
            disabled={!newMessage.trim()}
          >
            <Icon name="send" size={20} color={COLORS.text.inverse} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const renderTicketCard = (ticket: SupportTicket) => (
    <TouchableOpacity
      key={ticket.id}
      style={styles.ticketCard}
      onPress={() => openChat(ticket)}
      activeOpacity={0.8}
    >
      <View style={styles.ticketHeader}>
        <Text style={styles.ticketTitle}>{ticket.title}</Text>
        <View style={styles.ticketMeta}>
          <View style={[
            styles.priorityBadge,
            { backgroundColor: getPriorityColor(ticket.priority) + '20' }
          ]}>
            <Text style={[
              styles.priorityText,
              { color: getPriorityColor(ticket.priority) }
            ]}>
              {ticket.priority.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.ticketDescription} numberOfLines={2}>
        {ticket.description}
      </Text>

      <View style={styles.ticketFooter}>
        <View style={styles.ticketInfo}>
          <Text style={styles.ticketCategory}>
            {ticket.category.replace('_', ' ').toUpperCase()}
          </Text>
          <Text style={styles.ticketDate}>
            {new Date(ticket.createdAt).toLocaleDateString()}
          </Text>
        </View>
        
        <View style={styles.ticketStatus}>
          <View style={[
            styles.statusIndicator,
            { backgroundColor: getStatusColor(ticket.status) }
          ]} />
          <Text style={[
            styles.statusText,
            { color: getStatusColor(ticket.status) }
          ]}>
            {ticket.status.replace('_', ' ').toUpperCase()}
          </Text>
        </View>
      </View>

      {ticket.messages.length > 0 && (
        <View style={styles.lastMessage}>
          <Text style={styles.lastMessageLabel}>Last message:</Text>
          <Text style={styles.lastMessageText} numberOfLines={1}>
            {ticket.messages[ticket.messages.length - 1].message}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="support-agent" size={64} color={COLORS.text.disabled} />
      <Text style={styles.emptyTitle}>No Support Tickets</Text>
      <Text style={styles.emptyDescription}>
        Create a support ticket if you need help with anything
      </Text>
    </View>
  );

  return (
    <View style={globalStyles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Support</Text>
        <TouchableOpacity
          style={styles.createTicketButton}
          onPress={() => setShowCreateModal(true)}
        >
          <Icon name="add" size={20} color={COLORS.text.inverse} />
          <Text style={styles.createTicketButtonText}>New Ticket</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {supportTickets.length > 0 ? (
          supportTickets.map(renderTicketCard)
        ) : (
          renderEmptyState()
        )}
      </ScrollView>

      {/* Modals */}
      {renderCreateTicketModal()}
      {renderChatModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text.inverse,
  },
  createTicketButton: {
    backgroundColor: COLORS.text.inverse + '20',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 8,
  },
  createTicketButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginLeft: SPACING.xs,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  ticketCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  ticketTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
    flex: 1,
    marginRight: SPACING.sm,
  },
  ticketMeta: {
    alignItems: 'flex-end',
  },
  priorityBadge: {
    paddingHorizontal: SPACING.xs,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
  ticketDescription: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  ticketInfo: {
    flex: 1,
  },
  ticketCategory: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    fontWeight: '500',
    marginBottom: 4,
  },
  ticketDate: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.text.disabled,
  },
  ticketStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: SPACING.xs,
  },
  statusText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
  lastMessage: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.sm,
  },
  lastMessageLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.text.secondary,
    marginBottom: 2,
  },
  lastMessageText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.primary,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.secondary,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  emptyDescription: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
    textAlign: 'center',
    marginHorizontal: SPACING.md,
  },
  ticketStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ticketStatusText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    marginLeft: SPACING.xs,
  },
  modalContent: {
    flex: 1,
    padding: SPACING.md,
  },
  formSection: {
    marginBottom: SPACING.lg,
  },
  formLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  categoryButton: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryButtonText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.text.secondary,
    fontWeight: '500',
  },
  categoryButtonTextActive: {
    color: COLORS.text.inverse,
    fontWeight: '600',
  },
  priorityContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  priorityButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
  },
  priorityButtonActive: {
    backgroundColor: COLORS.primary,
  },
  priorityButtonText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    backgroundColor: COLORS.surface,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  createButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  disabledButton: {
    backgroundColor: COLORS.text.disabled,
  },
  createButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  
  // Chat modal styles
  chatContainer: {
    flex: 1,
    padding: SPACING.md,
  },
  messageContainer: {
    marginBottom: SPACING.md,
  },
  driverMessage: {
    alignItems: 'flex-end',
  },
  supportMessage: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: SPACING.sm,
    borderRadius: 12,
  },
  driverBubble: {
    backgroundColor: COLORS.primary,
  },
  supportBubble: {
    backgroundColor: COLORS.surface,
  },
  messageText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.primary,
  },
  messageTime: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
  },
  chatInputContainer: {
    flexDirection: 'row',
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    alignItems: 'flex-end',
  },
  chatInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    backgroundColor: COLORS.surface,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: COLORS.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: SPACING.sm,
  },
});

export default SupportScreen;