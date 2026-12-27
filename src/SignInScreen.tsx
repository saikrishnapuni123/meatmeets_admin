import React, { useState } from 'react';
import { KeyboardAvoidingView, Text, View } from 'react-native';
import { api, errorText } from './api';
import { Button, ErrorText, Field, styles } from './ui';

export default function SignInScreen({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const signIn = async () => {
    setBusy(true);
    setError('');
    try {
      await api.signIn(email.trim().toLowerCase(), password);
      onSignedIn();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.screen, { justifyContent: 'center' }]}>
      <View style={[styles.list, { gap: 16 }]}>
        <Text style={[styles.title, { fontSize: 28 }]}>MeatMeets Admin</Text>
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
        />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <ErrorText>{error}</ErrorText>
        <Button title="Sign in" onPress={signIn} busy={busy} />
      </View>
    </KeyboardAvoidingView>
  );
}
