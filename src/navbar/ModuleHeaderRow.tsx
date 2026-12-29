import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

type Props = {
  color: string;
  unread: boolean;
  onHelp: () => void;
  onWallet: () => void;
  onNotifications: () => void;
  walletLabel?: string;
  onAddress?: () => void;
  addressLabel?: string;
};

export default function ModuleHeaderRow({
  color, unread, onHelp, onWallet, onNotifications, walletLabel = 'Wallet', onAddress, addressLabel,
}: Props) {
  const brand = (
    <Text style={[styles.brand, { color }]} numberOfLines={1} adjustsFontSizeToFit>
      Reward Planners
    </Text>
  );
  return (
    <View style={styles.row}>
      {onAddress ? (
        <TouchableOpacity style={styles.name} onPress={onAddress} accessibilityRole="button"
          accessibilityLabel={addressLabel} activeOpacity={0.7}>
          {brand}
        </TouchableOpacity>
      ) : <View style={styles.name}>{brand}</View>}
      <TouchableOpacity style={styles.action} accessibilityRole="button" accessibilityLabel="Help" onPress={onHelp}>
        <MaterialCommunityIcons name="face-agent" size={23} color={color} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.action} accessibilityRole="button" accessibilityLabel={walletLabel} onPress={onWallet}>
        <MaterialCommunityIcons name="wallet-outline" size={22} color={color} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.action} accessibilityRole="button" accessibilityLabel="Notifications" onPress={onNotifications}>
        <MaterialCommunityIcons name="bell-outline" size={23} color={color} />
        {unread && <View style={styles.dot} />}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  name: { flex: 1, minHeight: 44, justifyContent: 'center', paddingRight: 4 },
  brand: { fontSize: 19, fontWeight: '800', letterSpacing: -0.55 },
  action: { width: 46, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 10, right: 12, width: 7, height: 7, borderRadius: 4, backgroundColor: '#E54747', borderWidth: 1, borderColor: '#FFFFFF' },
});
