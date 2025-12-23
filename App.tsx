import React from 'react';
import { Provider } from 'react-redux';
import { StatusBar } from 'react-native';
import Toast from 'react-native-toast-message';
import { store } from './src/store';
import AppNavigator from './src/navigation/AppNavigator';
import { COLORS } from './src/constants';

// Error boundary for catching JavaScript errors
import ErrorBoundary from 'react-native-error-boundary';

// Custom components
import ToastConfig from './src/components/Common/ToastConfig';

const App: React.FC = () => {
  return (
    <Provider store={store}>
      <ErrorBoundary>
        <StatusBar 
          barStyle="light-content" 
          backgroundColor={COLORS.primary}
          translucent={false}
        />
        <AppNavigator />
        <Toast config={ToastConfig} />
      </ErrorBoundary>
    </Provider>
  );
};

export default App;