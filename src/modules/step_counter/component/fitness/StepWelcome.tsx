import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { FitnessStackParamList } from '../../navigation/RewardHomeStack';
import { useContinueSetup } from '../../utils/fitnessSetup';
import {
  GradientPrimaryButton,
  SetupFeatures,
  StepOnboardingScreen,
} from '../StepCode/onboarding/components';

const StepWelcome = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<FitnessStackParamList, 'StepWelcome'>>();
  const { continueSetup, busy } = useContinueSetup();

  return (
    <StepOnboardingScreen
      progress={null}
      onBack={() => navigation.goBack()}
      backLabel={t('common:back')}
      title={t('stepCounter:ui.welcomeTitle').replace(/\n/g, ' ')}
      subtitle={t('stepCounter:stepWelcome.everyStepYouTakeBrings')}
      footer={
        <GradientPrimaryButton
          label={t('stepCounter:stepWelcome.letSGetMoving')}
          loading={busy}
          onPress={() => { void continueSetup({ fromWelcome: true }); }}
        />
      }
    >
      <SetupFeatures rows={[
        { icon: 'walk', label: t('stepCounter:r2.tracksYourDailyStepsAutomatically') },
        { icon: 'hand-coin-outline', label: t('stepCounter:r2.earnCoinsForHittingYourStep') },
        { icon: 'chart-bar', label: t('stepCounter:r2.seeYourWeeklyProgressAtA') },
        { icon: 'fire', label: t('stepCounter:r2.maintainStreaksForBonusRewards') },
      ]} />
    </StepOnboardingScreen>
  );
};

export default React.memo(StepWelcome);
