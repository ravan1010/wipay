import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import * as Location from 'expo-location';
import axios from 'axios';

const API_BASE_URL = 'https://your-backend-url.onrender.com'; // Replace with your server URL

export default function app() {
  const [form, setForm] = useState({
    storeName: '',
    email: '',
    phone: '',
    upiId: '',
    mcc: '5411', // Default Grocery Stores / Supermarkets
    lat: '',
    lng: '',
  });
  const [locLoading, setLocLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const getCurrentLocation = async () => {
    try {
      setLocLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to set store coordinates.');
        return;
      }

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setForm((prev) => ({
        ...prev,
        lat: loc.coords.latitude.toString(),
        lng: loc.coords.longitude.toString(),
      }));
    } catch (err) {
      Alert.alert('Location Error', err.message || 'Could not fetch GPS coordinates.');
    } finally {
      setLocLoading(false);
    }
  };

  const handleSubmit = async () => {
    const { storeName, email, phone, upiId, lat, lng, mcc } = form;

    if (!storeName || !email || !phone || !upiId || !lat || !lng) {
      Alert.alert('Missing Fields', 'Please fill in all fields and capture your store location.');
      return;
    }

    const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
    if (!upiRegex.test(upiId.trim())) {
      Alert.alert('Invalid UPI ID', 'Please enter a valid UPI ID (e.g., store@okaxis).');
      return;
    }

    try {
      setSubmitting(true);
      const res = await axios.post(`${API_BASE_URL}/api/admin/register`, {
        storeName: storeName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        upiId: upiId.trim(),
        mcc: mcc.trim() || '5411',
        lat: parseFloat(lat),
        lng: parseFloat(lng),
      });

      Alert.alert('Success', `Admin registered! ID: ${res.data.id}`);
      // Reset or navigate to dashboard
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Registration failed.';
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Merchant Registration</Text>

      <TextInput
        style={styles.input}
        placeholder="Store Name"
        value={form.storeName}
        onChangeText={(v) => handleChange('storeName', v)}
      />

      <TextInput
        style={styles.input}
        placeholder="Email Address"
        keyboardType="email-address"
        autoCapitalize="none"
        value={form.email}
        onChangeText={(v) => handleChange('email', v)}
      />

      <TextInput
        style={styles.input}
        placeholder="Phone Number"
        keyboardType="phone-pad"
        value={form.phone}
        onChangeText={(v) => handleChange('phone', v)}
      />

      <TextInput
        style={styles.input}
        placeholder="UPI ID (e.g., mystore@ybl)"
        autoCapitalize="none"
        value={form.upiId}
        onChangeText={(v) => handleChange('upiId', v)}
      />

      <TextInput
        style={styles.input}
        placeholder="MCC Code (default: 5411)"
        keyboardType="number-pad"
        value={form.mcc}
        onChangeText={(v) => handleChange('mcc', v)}
      />

      <View style={styles.locRow}>
        <TextInput
          style={[styles.input, styles.locInput]}
          placeholder="Latitude"
          keyboardType="numeric"
          value={form.lat}
          onChangeText={(v) => handleChange('lat', v)}
        />
        <TextInput
          style={[styles.input, styles.locInput]}
          placeholder="Longitude"
          keyboardType="numeric"
          value={form.lng}
          onChangeText={(v) => handleChange('lng', v)}
        />
      </View>

      <TouchableOpacity
        style={styles.locBtn}
        onPress={getCurrentLocation}
        disabled={locLoading}
      >
        {locLoading ? (
          <ActivityIndicator color="#1f2937" />
        ) : (
          <Text style={styles.locBtnText}>📍 Use Current Store Location</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.submitBtn}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitBtnText}>Register Store</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#f9fafb',
    flexGrow: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
    color: '#111827',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    fontSize: 15,
  },
  locRow: {
    flexDirection: 'row',
    gap: 10,
  },
  locInput: {
    flex: 1,
  },
  locBtn: {
    backgroundColor: '#e5e7eb',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  locBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  submitBtn: {
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});