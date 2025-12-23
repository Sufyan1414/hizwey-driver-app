import React, { useState, useEffect } from 'react';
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
import { useRoute, RouteProp } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Camera } from 'expo-camera';
import SignatureCanvas from 'expo-signature-canvas';
import {
  useGetOrderDetailsQuery,
  useConfirmDeliveryMutation,
  useUploadDeliveryPhotoMutation,
  useVerifyOTPMutation,
} from '../../store/slices/apiSlice';
import { updateActiveOrder } from '../../store/slices/orderSlice';
import { RootState } from '../../store';
import { globalStyles } from '../../styles/globalStyles';
import { 
  COLORS, 
  FONT_SIZES, 
  SPACING, 
  SUCCESS_MESSAGES 
} from '../../constants';
import { Order } from '../../types';

type RouteParams = {
  DeliveryConfirmation: {
    orderId: string;
  };
};

const DeliveryConfirmationScreen: React.FC = () => {
  const route = useRoute<RouteProp<RouteParams, 'DeliveryConfirmation'>>();
  const dispatch = useDispatch();
  const [step, setStep] = useState<'otp' | 'photo' | 'signature' | 'complete'>('otp');
  const [otp, setOtp] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);

  const { orderId } = route.params;
  const activeOrders = useSelector((state: RootState) => state.orders.activeOrders);
  const order = activeOrders.find(o => o.id === orderId);

  // API hooks
  const { data: orderData } = useGetOrderDetailsQuery(orderId);
  const [confirmDelivery] = useConfirmDeliveryMutation();
  const [uploadPhoto] = useUploadDeliveryPhotoMutation();
  const [verifyOTP] = useVerifyOTPMutation();

  useEffect(() => {
    requestCameraPermission();
  }, []);

  const requestCameraPermission = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasCameraPermission(status === 'granted');
  };

  const handleOTPVerification = async () => {
    if (!otp.trim()) {
      Alert.alert('Error', 'Please enter the OTP');
      return;
    }

    try {
      await verifyOTP({ orderId, otp }).unwrap();
      setStep('photo');
    } catch (error) {
      Alert.alert('Error', 'Invalid OTP. Please try again.');
    }
  };

  const handlePhotoCapture = () => {
    if (!hasCameraPermission) {
      Alert.alert('Permission Required', 'Camera permission is needed to capture delivery photo');
      return;
    }
    setShowCamera(true);
  };

  const handleTakePhoto = async () => {
    if (!showCamera) return;
    
    setShowCamera(false);
    // Photo capture logic would be implemented here
    // For now, we'll simulate a photo
    setPhotoUri('mock_photo_uri');
    setStep('signature');
  };

  const handleSignatureSave = (signatureData: string) => {
    setSignature(signatureData);
    setStep('complete');
  };

  const handleCompleteDelivery = async () => {
    try {
      let confirmationData: any = {
        customerName,
        notes: notes.trim() || undefined,
      };

      // Add confirmation method based on what's available
      if (otp && order?.otp) {
        confirmationData.confirmationType = 'otp';
        confirmationData.otp = otp;
      }
      
      if (photoUri) {
        confirmationData.confirmationType = 'photo';
        confirmationData.photos = [photoUri];
        await uploadPhoto({ orderId, photoUri }).unwrap();
      }
      
      if (signature) {
        confirmationData.confirmationType = 'signature';
        confirmationData.signature = signature;
      }

      if (!confirmationData.confirmationType) {
        confirmationData.confirmationType = 'none';
      }

      await confirmDelivery({ orderId, confirmationData }).unwrap();
      
      dispatch(updateActiveOrder({ orderId, updates: { status: 'delivered' } }));
      
      Alert.alert('Success', SUCCESS_MESSAGES.DELIVERY_CONFIRMED, [
        { text: 'OK', onPress: () => {/* Navigate back */} }
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to confirm delivery. Please try again.');
    }
  };

  const renderOTPVerification = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Icon name="verified-user" size={32} color={COLORS.primary} />
        <Text style={styles.stepTitle}>OTP Verification</Text>
      </View>
      <Text style={styles.stepDescription}>
        Please enter the 6-digit OTP provided by the customer to confirm delivery.
      </Text>
      
      {order?.otp && (
        <View style={styles.otpHint}>
          <Text style={styles.otpHintText}>
            Customer OTP: {order.otp}
          </Text>
        </View>
      )}

      <TextInput
        style={styles.otpInput}
        value={otp}
        onChangeText={setOtp}
        placeholder="Enter 6-digit OTP"
        keyboardType="numeric"
        maxLength={6}
        autoFocus
      />

      <TouchableOpacity
        style={[styles.nextButton, !otp.trim() && styles.disabledButton]}
        onPress={handleOTPVerification}
        disabled={!otp.trim()}
      >
        <Text style={styles.nextButtonText}>Verify OTP</Text>
      </TouchableOpacity>
    </View>
  );

  const renderPhotoCapture = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Icon name="camera-alt" size={32} color={COLORS.primary} />
        <Text style={styles.stepTitle}>Delivery Photo</Text>
      </View>
      <Text style={styles.stepDescription}>
        Take a photo of the delivered item or delivery location for verification.
      </Text>

      {photoUri ? (
        <View style={styles.photoPreview}>
          <Text style={styles.photoPreviewText}>Photo captured successfully</Text>
          <TouchableOpacity
            style={styles.retakeButton}
            onPress={() => {
              setPhotoUri(null);
              setShowCamera(true);
            }}
          >
            <Text style={styles.retakeButtonText}>Retake Photo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.cameraButton}
          onPress={handlePhotoCapture}
        >
          <Icon name="camera" size={48} color={COLORS.primary} />
          <Text style={styles.cameraButtonText}>Take Photo</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={[styles.nextButton, !photoUri && styles.disabledButton]}
        onPress={() => setStep('signature')}
        disabled={!photoUri}
      >
        <Text style={styles.nextButtonText}>Continue</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.skipButton}
        onPress={() => setStep('signature')}
      >
        <Text style={styles.skipButtonText}>Skip Photo</Text>
      </TouchableOpacity>
    </View>
  );

  const renderSignatureCapture = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Icon name="draw" size={32} color={COLORS.primary} />
        <Text style={styles.stepTitle}>Customer Signature</Text>
      </View>
      <Text style={styles.stepDescription}>
        Ask the customer to sign below to confirm delivery.
      </Text>

      <View style={styles.signatureContainer}>
        <SignatureCanvas
          onOK={handleSignatureSave}
          onEmpty={() => setSignature(null)}
          descriptionText=""
          clearText="Clear"
          confirmText="Save"
          webStyle={styles.signaturePad}
        />
      </View>

      <TouchableOpacity
        style={[styles.nextButton, styles.primaryButton]}
        onPress={() => setStep('complete')}
      >
        <Text style={styles.nextButtonText}>Continue Without Signature</Text>
      </TouchableOpacity>
    </View>
  );

  const renderCompletionForm = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Icon name="check-circle" size={32} color={COLORS.success} />
        <Text style={styles.stepTitle}>Delivery Complete</Text>
      </View>
      <Text style={styles.stepDescription}>
        Please confirm the customer's name and add any additional notes.
      </Text>

      <TextInput
        style={styles.nameInput}
        value={customerName}
        onChangeText={setCustomerName}
        placeholder="Customer Name"
        autoCapitalize="words"
      />

      <TextInput
        style={styles.notesInput}
        value={notes}
        onChangeText={setNotes}
        placeholder="Additional notes (optional)"
        multiline
        numberOfLines={3}
      />

      <TouchableOpacity
        style={[styles.completeButton, !customerName.trim() && styles.disabledButton]}
        onPress={handleCompleteDelivery}
        disabled={!customerName.trim()}
      >
        <Icon name="check" size={20} color={COLORS.text.inverse} />
        <Text style={styles.completeButtonText}>Complete Delivery</Text>
      </TouchableOpacity>
    </View>
  );

  const renderProgressIndicator = () => (
    <View style={styles.progressContainer}>
      {['otp', 'photo', 'signature', 'complete'].map((stepName, index) => (
        <View key={stepName} style={styles.progressStep}>
          <View style={[
            styles.progressCircle,
            getStepIndex(step) >= index && styles.progressCircleActive
          ]}>
            <Text style={[
              styles.progressNumber,
              getStepIndex(step) >= index && styles.progressNumberActive
            ]}>
              {index + 1}
            </Text>
          </View>
          {index < 3 && (
            <View style={[
              styles.progressLine,
              getStepIndex(step) > index && styles.progressLineActive
            ]} />
          )}
        </View>
      ))}
    </View>
  );

  const getStepIndex = (currentStep: string): number => {
    const steps = ['otp', 'photo', 'signature', 'complete'];
    return steps.indexOf(currentStep);
  };

  const renderCameraModal = () => (
    <Modal visible={showCamera} animationType="slide">
      <View style={styles.cameraContainer}>
        <Camera
          style={styles.camera}
          type={Camera.Constants.Type.back}
        >
          <View style={styles.cameraOverlay}>
            <Text style={styles.cameraInstruction}>
              Position the item in the frame and tap to capture
            </Text>
            <TouchableOpacity
              style={styles.captureButton}
              onPress={handleTakePhoto}
            >
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelCameraButton}
              onPress={() => setShowCamera(false)}
            >
              <Text style={styles.cancelCameraText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Camera>
      </View>
    </Modal>
  );

  return (
    <View style={globalStyles.container}>
      {renderProgressIndicator()}
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {step === 'otp' && renderOTPVerification()}
        {step === 'photo' && renderPhotoCapture()}
        {step === 'signature' && renderSignatureCapture()}
        {step === 'complete' && renderCompletionForm()}
      </ScrollView>

      {renderCameraModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.card,
  },
  progressStep: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressCircleActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  progressNumber: {
    fontSize: FONT_SIZES.sm,
    fontWeight: 'bold',
    color: COLORS.text.secondary,
  },
  progressNumberActive: {
    color: COLORS.text.inverse,
  },
  progressLine: {
    width: 40,
    height: 2,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.sm,
  },
  progressLineActive: {
    backgroundColor: COLORS.primary,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  stepContainer: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.xl,
    marginBottom: SPACING.md,
  },
  stepHeader: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  stepTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginTop: SPACING.sm,
  },
  stepDescription: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  otpHint: {
    backgroundColor: COLORS.warning + '20',
    padding: SPACING.md,
    borderRadius: 8,
    marginBottom: SPACING.lg,
  },
  otpHintText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.warning,
    textAlign: 'center',
    fontWeight: '600',
  },
  otpInput: {
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.md,
    fontSize: FONT_SIZES.xl,
    textAlign: 'center',
    fontFamily: 'monospace',
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.surface,
  },
  cameraButton: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 12,
    marginBottom: SPACING.lg,
  },
  cameraButtonText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.primary,
    marginTop: SPACING.md,
    fontWeight: '600',
  },
  photoPreview: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    backgroundColor: COLORS.success + '20',
    borderRadius: 12,
    marginBottom: SPACING.lg,
  },
  photoPreviewText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.success,
    fontWeight: '600',
    marginBottom: SPACING.md,
  },
  retakeButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
  },
  retakeButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  signatureContainer: {
    height: 200,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.surface,
  },
  signaturePad: {
    border: 'none',
  },
  nameInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.surface,
    height: 80,
    textAlignVertical: 'top',
  },
  nextButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
  },
  completeButton: {
    backgroundColor: COLORS.success,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  disabledButton: {
    backgroundColor: COLORS.text.disabled,
  },
  nextButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
  },
  completeButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    marginLeft: SPACING.sm,
  },
  skipButton: {
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  skipButtonText: {
    color: COLORS.text.secondary,
    fontSize: FONT_SIZES.md,
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  cameraInstruction: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.md,
    textAlign: 'center',
    marginHorizontal: SPACING.lg,
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.text.inverse,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
  },
  cancelCameraButton: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  cancelCameraText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.md,
  },
});

export default DeliveryConfirmationScreen;