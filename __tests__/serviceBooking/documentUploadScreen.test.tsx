import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { Text, TextInput, TouchableOpacity } from 'react-native';

jest.setTimeout(30000);

const mockNavigate = jest.fn();
const mockReset = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, reset: mockReset, goBack: jest.fn() }),
  useRoute: () => ({ params: { order_id: 0, parent_order_id: 'p1' } }),
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k.replace('common:', '') }) }));
jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { text: '#111', secondaryText: '#555' } }),
}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('../../src/modules/services/component/constant/navbar/ScreenHeaderColor', () => {
  const { Text: HeaderText } = require('react-native');
  return ({ title }: { title: string }) => <HeaderText>{title}</HeaderText>;
});
jest.mock('../../src/modules/common/order/ReturnHomeButton', () => () => null);
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('react-native-image-picker', () => ({ launchImageLibrary: jest.fn() }));
jest.mock('../../src/modules/services/api/DocumentAPI', () => ({
  fetchParentOrderDocuments: jest.fn(),
  submitParentOrderDocuments: jest.fn(),
  DOCUMENT_MAX_BYTES: 10 * 1024 * 1024,
  DOCUMENT_ALLOWED_HINT: 'max 10 MB',
}));

const api = require('../../src/modules/services/api/DocumentAPI');
const { launchImageLibrary } = require('react-native-image-picker');
const DocumentUpload = require('../../src/modules/services/component/cart/DocumentUpload').default;

const YOU = '11111111-1111-4111-8111-111111111111';
const FATHER = '22222222-2222-4222-8222-222222222222';
const panSlot = (slot_ref: string, applicant: object) => ({
  slot_ref, upload_field: slot_ref, document_key: 'pan_card', shared_key: true, document_name: 'PAN Card', subject: 'applicant',
  applicant, is_mandatory: true, is_expirable: false, uploaded: false, uploaded_at: null, expiry_date: null, document_number: null,
  file_url: null, requirement: 'mandatory', instructions: null, condition_note: null, requires_document_number: true,
  number_label: 'PAN number', for_services: ['PAN Card Services'], service_orders: [], verification_status: null, rejection_reason: null,
});
const slotsResponse = {
  success: true,
  data: {
    parent_order_id: 'p1', document_mode: 'applicant_slots', can_submit: false,
    outstanding_mandatory: ['pan_card'], outstanding_slots: [YOU, FATHER],
    documents: [
      panSlot(FATHER, { applicant_ref: 'a2', applicant_type: 'someone_else', name: 'Ramesh Kumar', relationship: 'father' }),
      panSlot(YOU, { applicant_ref: 'a1', applicant_type: 'self', name: null, relationship: null }),
    ],
  },
};

const texts = (r: ReactTestRenderer) =>
  r.root.findAllByType(Text).map(node => {
    const flat = (c: unknown): string => Array.isArray(c) ? c.map(flat).join('') : typeof c === 'string' || typeof c === 'number' ? String(c) : (c as any)?.props ? flat((c as any).props.children) : '';
    return flat(node.props.children);
  });
const pressText = (r: ReactTestRenderer, label: string, nth = 0) => {
  const buttons = r.root.findAllByType(TouchableOpacity).filter(b => b.findAllByType(Text).some(t => t.props.children === label));
  return buttons[nth].props.onPress();
};

let renderer: ReactTestRenderer;
const flush = () => act(async () => { await new Promise(res => setTimeout(res, 0)); });

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ doNotFake: ['setTimeout'] });
});
afterEach(() => {
  act(() => renderer?.unmount());
  jest.useRealTimers();
});

describe('DocumentUpload — applicant slots', () => {
  it('groups by applicant and uploads each PAN to its own slot', async () => {
    api.fetchParentOrderDocuments.mockResolvedValue(slotsResponse);
    api.submitParentOrderDocuments.mockResolvedValue({ success: true, data: { status: 'documents_uploaded', saved_slots: [YOU, FATHER] } });
    launchImageLibrary
      .mockResolvedValueOnce({ assets: [{ uri: 'file://you.jpg', fileName: 'you.jpg', type: 'image/jpeg', fileSize: 1000 }] })
      .mockResolvedValueOnce({ assets: [{ uri: 'file://father.jpg', fileName: 'father.jpg', type: 'image/jpeg', fileSize: 1000 }] });

    await act(async () => { renderer = TestRenderer.create(<DocumentUpload />); });
    await flush();

    const shown = texts(renderer);
    // Account holder first, then the other applicant, each with their own PAN card.
    const youIdx = shown.findIndex(t => t.startsWith('You'));
    const fatherIdx = shown.findIndex(t => t.startsWith('Ramesh Kumar'));
    expect(youIdx).toBeGreaterThan(-1);
    expect(fatherIdx).toBeGreaterThan(youIdx);
    expect(shown.filter(t => t === 'PAN Card')).toHaveLength(2);
    expect(shown.filter(t => t === '1 needed')).toHaveLength(2);

    // Pick a file for each slot (You first in render order).
    for (const nth of [0, 0]) {
      await act(async () => { pressText(renderer, 'Upload', nth); });
      await act(async () => { pressText(renderer, 'Photo or video'); });
      await act(async () => { await new Promise(res => setTimeout(res, 200)); });
    }

    // Each picked PAN needs its own number.
    const inputs = renderer.root.findAllByType(TextInput);
    expect(inputs).toHaveLength(2);
    act(() => inputs[0].props.onChangeText('ABCDE1234F'));
    act(() => renderer.root.findAllByType(TextInput)[1].props.onChangeText('PQRSX9876Z'));

    await act(async () => { pressText(renderer, 'Submit Documents'); });
    await flush();

    expect(api.submitParentOrderDocuments).toHaveBeenCalledTimes(1);
    const [, payload] = api.submitParentOrderDocuments.mock.calls[0];
    expect(payload.map((p: any) => [p.field, p.document_number, p.file.name]).sort()).toEqual([
      [YOU, 'ABCDE1234F', 'you.jpg'],
      [FATHER, 'PQRSX9876Z', 'father.jpg'],
    ]);
    expect(mockReset).toHaveBeenCalled();
  });

  it('reloads the list when the server reports DOCUMENT_SLOT_AMBIGUOUS', async () => {
    const { Alert } = require('react-native');
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((...args: any[]) => args[2]?.[0]?.onPress?.());
    api.fetchParentOrderDocuments.mockResolvedValue(slotsResponse);
    api.submitParentOrderDocuments.mockRejectedValue({
      response: { status: 409, data: { success: false, code: 'DOCUMENT_SLOT_AMBIGUOUS', message: 'Update the app', document_key: 'pan_card' } },
    });
    launchImageLibrary.mockResolvedValue({ assets: [{ uri: 'file://x.jpg', fileName: 'x.jpg', type: 'image/jpeg', fileSize: 10 }] });

    await act(async () => { renderer = TestRenderer.create(<DocumentUpload />); });
    await flush();
    await act(async () => { pressText(renderer, 'Upload', 0); });
    await act(async () => { pressText(renderer, 'Photo or video'); });
    await act(async () => { await new Promise(res => setTimeout(res, 200)); });
    act(() => renderer.root.findAllByType(TextInput)[0].props.onChangeText('ABCDE1234F'));

    await act(async () => { pressText(renderer, 'Save & Upload Later'); });
    await flush();

    expect(alert).toHaveBeenCalledWith('Documents updated', 'Update the app', expect.any(Array));
    expect(api.fetchParentOrderDocuments).toHaveBeenCalledTimes(2);
    alert.mockRestore();
  });

  it('keeps the flat Required list for legacy orders', async () => {
    api.fetchParentOrderDocuments.mockResolvedValue({
      success: true,
      data: { parent_order_id: 'p1', can_submit: false, outstanding_mandatory: ['pan_card'], documents: [{ ...panSlot('', null), slot_ref: undefined, upload_field: undefined, applicant: undefined }] },
    });
    await act(async () => { renderer = TestRenderer.create(<DocumentUpload />); });
    await flush();
    const shown = texts(renderer);
    expect(shown.some(t => t.startsWith('You'))).toBe(false);
    expect(shown).toContain('requiredDocuments');
    expect(shown).toContain('PAN Card');
  });
});
