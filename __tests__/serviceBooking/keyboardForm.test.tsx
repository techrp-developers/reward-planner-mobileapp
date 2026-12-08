import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Keyboard, Platform, Text, TextInput } from 'react-native';

jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { text: '#111', secondaryText: '#555' } }),
}));
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('../../src/modules/services/api/ServiceAPI', () => ({ getAllServiceCategories: jest.fn(async () => []) }));

const { useKeyboardVisibility, __resetKeyboardStoreForTests } = require('../../src/bottombar/hooks/useKeyboardVisibility');
const { ServiceThemeProvider, getServiceCategoryTheme } = require('../../src/modules/services/theme/serviceTheme');
const ServiceFormInput = require('../../src/modules/services/component/common/ServiceFormInput').default;
const { FORM_INPUT_COLORS } = require('../../src/modules/services/component/common/ServiceFormInput');
const ServiceBottomBar = require('../../src/modules/services/component/common/ServiceBottomBar').default;
const KeyboardAwareForm = require('../../src/modules/services/component/common/KeyboardAwareForm').default;
const ApplicantSection = require('../../src/modules/services/component/booking/ApplicantSection').default;
const DynamicBookingForm = require('../../src/modules/services/component/booking/DynamicBookingForm').default;

type Handler = (event?: unknown) => void;
let handlers: Record<string, Handler[]> = {};

beforeEach(() => {
  __resetKeyboardStoreForTests();
  handlers = {};
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, handler: Handler) => {
    (handlers[name] = handlers[name] || []).push(handler);
    return { remove: () => { handlers[name] = (handlers[name] || []).filter(h => h !== handler); } };
  }) as never);
});

afterEach(() => {
  jest.restoreAllMocks();
});

const showKeyboard = (height = 300) => act(() => {
  [...(handlers.keyboardDidShow || []), ...(handlers.keyboardWillShow || [])]
    .forEach(h => h({ endCoordinates: { height, screenY: 800 - height } }));
});
const hideKeyboard = () => act(() => {
  [...(handlers.keyboardDidHide || []), ...(handlers.keyboardWillHide || [])].forEach(h => h());
});

const government = { name: 'Government Documents' };
const inTheme = (node: React.ReactElement) => <ServiceThemeProvider category={government}>{node}</ServiceThemeProvider>;
const flat = (style: unknown) => Object.assign({}, ...([style].flat(Infinity) as object[]).filter(Boolean));

describe('shared keyboard store', () => {
  it('reports visibility and height, with one native subscription for every reader', () => {
    const seen: any[] = [];
    function Probe({ id }: { id: number }) {
      seen[id] = useKeyboardVisibility();
      return null;
    }
    act(() => {
      TestRenderer.create(<><Probe id={0} /><Probe id={1} /><Probe id={2} /></>);
    });
    // One show + one hide listener, however many components read it.
    expect(Keyboard.addListener).toHaveBeenCalledTimes(2);
    expect(seen[0].visible).toBe(false);

    showKeyboard(280);
    expect(seen.map(s => s.visible)).toEqual([true, true, true]);
    expect(seen[1].height).toBe(280);

    hideKeyboard();
    expect(seen[2]).toEqual({ visible: false, height: 0, screenY: 0 });
  });

  it('treats a zero-height show (hardware keyboard) as hidden', () => {
    let state: any;
    function Probe() {
      state = useKeyboardVisibility();
      return null;
    }
    act(() => {
      TestRenderer.create(<Probe />);
    });
    showKeyboard(0);
    expect(state.visible).toBe(false);
  });
});

describe('sticky footer and the keyboard', () => {
  const bar = () => inTheme(<ServiceBottomBar price={null} label="Save & Continue" onPress={() => {}} bottomOffset={0} />);

  it('hides Save & Continue while the keyboard is open and brings it back after', () => {
    let r!: TestRenderer.ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(bar());
    });
    // The bar stays mounted but leaves the layout (display: none) while typing.
    const shown = () => {
      const barNode = r.root.findAll(node => node.props.testID === 'service-bottom-bar')[0];
      return flat(barNode.props.style).display !== 'none';
    };
    expect(shown()).toBe(true);
    showKeyboard();
    expect(shown()).toBe(false);
    hideKeyboard();
    expect(shown()).toBe(true);
  });

  it('can opt out (a footer that must stay)', () => {
    let r!: TestRenderer.ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(inTheme(<ServiceBottomBar price={null} label="Pay Now" onPress={() => {}} bottomOffset={0} hideOnKeyboard={false} />));
    });
    showKeyboard();
    const barNode = r.root.findAll(node => node.props.testID === 'service-bottom-bar')[0];
    expect(flat(barNode.props.style).display).not.toBe('none');
  });
});

describe('KeyboardAwareForm', () => {
  it('uses the footer inset while closed and only the measured overlap plus clearance while open', () => {
    let r!: TestRenderer.ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(
        <KeyboardAwareForm footerInset={76}><Text>Form</Text></KeyboardAwareForm>,
      );
    });
    const scroll = () => r.root.findAll(node => node.props.keyboardShouldPersistTaps === 'handled')[0];
    expect(flat(scroll().props.contentContainerStyle).paddingBottom).toBe(76);

    // Closed at 600 dp; the window then shrinks by the whole keyboard (adjustResize worked).
    act(() => scroll().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 600 } } }));
    showKeyboard(300);
    act(() => scroll().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 300 } } }));
    // Nothing is covered, so only the clearance is added: no keyboard-sized white gap.
    expect(flat(scroll().props.contentContainerStyle).paddingBottom).toBe(20);
    hideKeyboard();
    expect(flat(scroll().props.contentContainerStyle).paddingBottom).toBe(76);
  });

  it('when the window does not resize (Android edge-to-edge), the covered part is padded once', () => {
    const os = Platform.OS;
    (Platform as { OS: string }).OS = 'android';
    let r!: TestRenderer.ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(<KeyboardAwareForm footerInset={76}><Text>Form</Text></KeyboardAwareForm>);
    });
    const scroll = () => r.root.findAll(node => node.props.keyboardShouldPersistTaps === 'handled')[0];
    act(() => scroll().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 600 } } }));
    showKeyboard(300);
    expect(flat(scroll().props.contentContainerStyle).paddingBottom).toBe(320);
    (Platform as { OS: string }).OS = os;
  });

  it('keeps taps on buttons working while the keyboard is open', () => {
    let r!: TestRenderer.ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(<KeyboardAwareForm><Text>Form</Text></KeyboardAwareForm>);
    });
    expect(r.root.findAll(node => node.props.keyboardShouldPersistTaps === 'handled').length).toBeGreaterThan(0);
  });
});

describe('ServiceFormInput', () => {
  const render = (props: Record<string, unknown> = {}) => {
    let r!: TestRenderer.ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(inTheme(<ServiceFormInput label="Applicant full name" value="" onChangeText={() => {}} required {...props} />));
    });
    return r;
  };

  it('matches the field spec: 50 dp, radius 12, 14 dp padding, 15.5 text and neutral colours', () => {
    const input = render().root.findByType(TextInput);
    const style = flat(input.props.style);
    expect(style.height).toBe(50);
    expect(style.borderRadius).toBe(12);
    expect(style.paddingHorizontal).toBe(14);
    expect(style.fontSize).toBe(15.5);
    expect(style.borderColor).toBe(FORM_INPUT_COLORS.border);
    expect(style.backgroundColor).toBe('#FFFFFF');
    expect(style.color).toBe('#171B27');
    expect(input.props.placeholderTextColor).toBe('#737B88');
  });

  it('focus uses the category colour for border, tint and cursor', () => {
    const r = render();
    const gov = getServiceCategoryTheme(government, false);
    act(() => r.root.findByType(TextInput).props.onFocus({}));
    const input = r.root.findByType(TextInput);
    const style = flat(input.props.style);
    expect(style.borderColor).toBe(gov.primary);
    expect(style.backgroundColor).toBe(gov.highlight);
    expect(input.props.cursorColor).toBe(gov.primary);
    expect(input.props.selectionColor).toBe(gov.primary);
  });

  it('errors stay red and are shown under the field', () => {
    const r = render({ error: 'Enter the applicant name.' });
    act(() => r.root.findByType(TextInput).props.onFocus({}));
    expect(flat(r.root.findByType(TextInput).props.style).borderColor).toBe(FORM_INPUT_COLORS.error);
    expect(r.root.findAllByType(Text).some(t => t.props.children === 'Enter the applicant name.')).toBe(true);
  });

  it('multi-line answers are at least 110 dp and start at the top', () => {
    const input = render({ multiline: true }).root.findByType(TextInput);
    expect(flat(input.props.style).minHeight).toBe(110);
    expect(input.props.textAlignVertical).toBe('top');
    expect(input.props.returnKeyType).toBe('default');
  });
});

describe('form fields use the right keyboards', () => {
  const someoneElse = () => {
    let r!: TestRenderer.ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(inTheme(
        <ApplicantSection
          options={['self', 'someone_else']}
          relationships={['spouse']}
          self={{ name: 'A', mobile: '9876543210', email: null }}
          applicantType="someone_else"
          onApplicantTypeChange={() => {}}
          someoneElse={{ name: '', mobile: '', email: '', relationship: '' }}
          onSomeoneElseChange={() => {}}
          selfFallback={{ name: '', mobile: '', email: '' }}
          onSelfFallbackChange={() => {}}
          errors={{}}
        />,
      ));
    });
    return r.root.findAllByType(TextInput);
  };

  it('someone else: name capitalises words, mobile uses the phone pad, email never autocapitalises', () => {
    const [name, mobile, email] = someoneElse();
    expect(name.props.autoCapitalize).toBe('words');
    expect(name.props.keyboardType ?? 'default').toBe('default');
    expect(mobile.props.keyboardType).toBe('phone-pad');
    expect(email.props.keyboardType).toBe('email-address');
    expect(email.props.autoCapitalize).toBe('none');
    expect(email.props.autoCorrect).toBe(false);
    expect(name.props.returnKeyType).toBe('next');
  });

  it('dynamic booking fields: textarea is multi-line, date uses the number pad', () => {
    let r!: TestRenderer.ReactTestRenderer;
    const field = (key: string, input_type: string) => ({
      key, label: key, input_type, options: null, is_required: true, visible_when: null, required_when: null,
      placeholder: null, help_text: null, validation: {},
    });
    act(() => {
      r = TestRenderer.create(inTheme(
        <DynamicBookingForm
          fields={[field('notes', 'textarea'), field('dob', 'date'), field('email', 'email')]}
          answers={{}}
          errors={{}}
          onChange={() => {}}
        />,
      ));
    });
    const [notes, dob, email] = r.root.findAllByType(TextInput);
    expect(notes.props.multiline).toBe(true);
    expect(dob.props.keyboardType).toBe('number-pad');
    expect(email.props.autoCapitalize).toBe('none');
  });
});
