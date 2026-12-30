import fs from 'fs';
import path from 'path';
import { resolveNotificationTarget } from '../../src/modules/common/notifications/notificationRouting';
import {
  getDedupeKey,
  getNotificationImage,
  parsePushData,
  RecentKeys,
  sanitizeImageUrl,
} from '../../src/modules/common/notifications/pushPayload';

jest.mock('../../src/config/apiConfig', () => ({ SERVER_URL: 'http://192.168.1.160:5000' }));

const base = { module: '', type: '', referenceType: '', referenceId: '', actionUrl: '', screen: '' };

describe('Firebase Android config', () => {
  it('packages the primary project for com.rewardsplanners', () => {
    const file = path.join(__dirname, '../../android/app/google-services.json');
    const config = JSON.parse(fs.readFileSync(file, 'utf8'));
    const client = config.client.find(
      (c: any) => c.client_info.android_client_info.package_name === 'com.rewardsplanners',
    );

    expect(config.project_info.project_id).toBe('reward-planners-2324d');
    expect(config.project_info.project_number).toBe('1072834182730');
    expect(client.client_info.mobilesdk_app_id).toBe('1:1072834182730:android:333b39b619d5df456cf0b3');
    expect(JSON.stringify(config)).not.toContain('rewardplanners-ebbe4');
  });

  it('ships no service-account credentials in the app', () => {
    const file = fs.readFileSync(path.join(__dirname, '../../android/app/google-services.json'), 'utf8');
    expect(file).not.toMatch(/private_key|client_email|service_account/);
  });
});

describe('resolveNotificationTarget', () => {
  it('opens the chat inbox for chat pushes (no partial conversation object)', () => {
    expect(resolveNotificationTarget({ ...base, module: 'chat', type: 'chat_message', referenceId: '9' }))
      .toEqual(expect.objectContaining({ route: 'Chat', params: { screen: 'ChatInbox' }, isFallback: false }));
  });

  it('opens ecommerce order details by id', () => {
    expect(resolveNotificationTarget({ ...base, actionUrl: '/orders/order-details/42' }))
      .toEqual(expect.objectContaining({ route: 'OrderConfirmedScreen', params: { order_id: 42 }, destinationType: 'order' }));
  });

  it('opens service order details', () => {
    expect(resolveNotificationTarget({ ...base, referenceType: 'service_order', referenceId: 'SO-7' }).params)
      .toEqual({ screen: 'ServiceOrderDetail', params: { parent_order_id: 'SO-7' } });
  });

  it('opens the Cleaning & Restoration bill for a payment request, otherwise the enquiry', () => {
    const payment = resolveNotificationTarget({
      ...base, type: 'clean_restoration_payment_requested', referenceType: 'clean_restoration_enquiry', referenceId: '31',
      actionUrl: '/essential/clean-and-restoration/enquiries/31',
    });
    expect(payment).toEqual(expect.objectContaining({
      route: 'ServiceStack', destinationType: 'clean_restoration_enquiry', isFallback: false,
      params: { screen: 'CleaningRestorationPayment', params: { enquiryId: '31' } },
    }));
    expect(resolveNotificationTarget({ ...base, type: 'clean_restoration_paid', referenceType: 'clean_restoration_enquiry', referenceId: '31' }).params)
      .toEqual({ screen: 'CleaningRestorationEnquiryDetail', params: { enquiryId: '31' } });
    expect(resolveNotificationTarget({ ...base, actionUrl: '/essential/clean-and-restoration/enquiries/8' }).params)
      .toEqual({ screen: 'CleaningRestorationEnquiryDetail', params: { enquiryId: '8' } });
    expect(resolveNotificationTarget({ ...base, referenceType: 'clean_restoration_enquiry', referenceId: 'abc' }).isFallback).toBe(true);
  });

  it('maps backend screen hints and exact action urls', () => {
    expect(resolveNotificationTarget({ ...base, actionUrl: '/wallet' }).route).toBe('WalletHistory');
    expect(resolveNotificationTarget({ ...base, screen: 'BbpsHome' }).route).toBe('BBPSHomeStack');
  });

  it('falls back to the inbox for general announcements and unknown destinations', () => {
    const announcement = resolveNotificationTarget({ ...base, module: 'common', type: 'announcement' });
    const unknown = resolveNotificationTarget({ ...base, actionUrl: 'https://evil.example/phish', screen: 'AdminPanel' });

    expect(announcement).toEqual(expect.objectContaining({ route: 'Notification', isFallback: true }));
    expect(unknown).toEqual(expect.objectContaining({ route: 'Notification', isFallback: true }));
  });

  it('honours allowlisted target_route metadata and strips non-primitive params', () => {
    const result = resolveNotificationTarget({
      ...base,
      metadata: { target_route: { path: ['App', 'Orders'], params: { tab: 'open', nested: { x: 1 } } } },
    });
    expect(result).toEqual(expect.objectContaining({ route: 'Orders', params: { tab: 'open' } }));
  });

  it('ignores target_route pointing at non-allowlisted screens', () => {
    const result = resolveNotificationTarget({
      ...base,
      metadata: { target_route: { path: ['App', 'Checkout'] } },
    });
    expect(result.isFallback).toBe(true);
  });

  it.each([
    ['product', 'ProductDescription', { productId: 7 }],
    ['category', 'Category', { categoryId: 7 }],
    ['collection', 'CampaignProducts', { campaignId: 7 }],
    ['promotion', 'CampaignProducts', { contentId: 7 }],
  ])('routes %s destinations to the existing ecommerce screen', (destination_type, screen, params) => {
    const result = resolveNotificationTarget({ ...base, metadata: JSON.stringify({ destination_type, destination_id: 7 }) });
    expect(result).toMatchObject({ route: 'Home', params: { screen: 'ProductModule', params: { screen, params } } });
  });

  it('keeps a CRM test campaign with no destination in the inbox', () => {
    const result = resolveNotificationTarget({
      ...base, module: 'common', type: 'campaign_marketing', referenceType: 'campaign',
      referenceId: 'campaign-test-9-1793439247455',
      metadata: { campaign_id: 9, category: 'marketing' },
    });
    expect(result.route).toBe('Notification');
    expect(result.isFallback).toBe(true);
  });
});

describe('push payload parsing', () => {
  it('parses notification_id and rejects junk ids', () => {
    expect(parsePushData({ notification_id: '12345' }).notificationId).toBe(12345);
    expect(parsePushData({ notification_id: 'abc' }).notificationId).toBeNull();
    expect(parsePushData(undefined).module).toBe('');
  });

  it('only allows https images from our own domains', () => {
    expect(sanitizeImageUrl('https://cdn.rewardplanners.com/a.png')).toBe('https://cdn.rewardplanners.com/a.png');
    expect(sanitizeImageUrl('http://cdn.rewardplanners.com/a.png')).toBeNull();
    expect(sanitizeImageUrl('https://rewardplanners.com.evil.io/a.png')).toBeNull();
    // eslint-disable-next-line no-script-url -- deliberately hostile input
    expect(sanitizeImageUrl('javascript:alert(1)')).toBeNull();
  });

  it('reads persisted Android artwork from metadata and skips unsafe candidates', () => {
    const image = 'https://cdn.rewardplanners.com/sale.jpg';
    expect(getNotificationImage({ metadata: { image_url: image } })).toBe(image);
    expect(getNotificationImage({ metadata: JSON.stringify({ imageUrl: image }) }, 'https://other.example/sale.jpg')).toBe(image);
    expect(getNotificationImage({ metadata: '{bad json' })).toBeNull();
    expect(sanitizeImageUrl('http://192.168.1.160:50001/a.png')).toBeNull();
  });

  it('dedupes on notification_id, then messageId, never on text', () => {
    expect(getDedupeKey({ messageId: 'm1', data: { notification_id: '7' } })).toBe('n:7');
    expect(getDedupeKey({ messageId: 'm1', data: {} })).toBe('m:m1');
    expect(getDedupeKey({ data: { title: 'Hi' } })).toBeNull();
  });

  it('keeps two distinct messages with identical text', () => {
    const keys = new RecentKeys(10);
    expect(keys.markFirstSeen(getDedupeKey({ messageId: 'a', data: { title: 'Order shipped' } }))).toBe(true);
    expect(keys.markFirstSeen(getDedupeKey({ messageId: 'b', data: { title: 'Order shipped' } }))).toBe(true);
    expect(keys.markFirstSeen(getDedupeKey({ messageId: 'a' }))).toBe(false);
  });

  it('evicts the oldest key when full', () => {
    const keys = new RecentKeys(2);
    keys.markFirstSeen('a');
    keys.markFirstSeen('b');
    keys.markFirstSeen('c');
    expect(keys.markFirstSeen('a')).toBe(true);
  });
});

describe('mutual fund notifications',()=>{
 it.each([
 ['MfOrderDetails','MFOrderDetail','orderId'],
 ['MfPaymentDetails','MFPaymentStatus','paymentId'],
 ['MfMandateDetails','MFPlans','mandateId'],
 ['MfPlanDetails','MFPlans','planId'],
 ])('opens %s with its server ID',(screen,route,key)=>{
 expect(resolveNotificationTarget({...base,module:'mutual_fund',screen,referenceId:'23'})).toMatchObject({route:'ServiceStack',params:{screen:route,params:{[key]:23}}});
 });
 it('falls back to the MF home for an invalid order ID',()=>{
 expect(resolveNotificationTarget({...base,module:'mutual_fund',screen:'MfOrderDetails',referenceId:'-1'}).params).toMatchObject({screen:'MFInvestHome'});
 });
});
