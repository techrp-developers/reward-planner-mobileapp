package com.rewardsplanners

import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.view.ViewGroup
import android.view.ViewTreeObserver
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import dev.matinzd.healthconnect.permissions.HealthConnectPermissionDelegate

class MainActivity : ReactActivity() {

  private var splashCleared = false
  private var splashLayoutListener: ViewTreeObserver.OnGlobalLayoutListener? = null

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "RewardsPlanners"

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    HealthConnectPermissionDelegate.setPermissionDelegate(
      this,
      "com.google.android.healthconnect.controller" 
    )
    installSplashClearListener()
  }

  override fun onDestroy() {
    removeSplashClearListener()
    super.onDestroy()
  }

  private fun installSplashClearListener() {
    val content = findViewById<ViewGroup>(android.R.id.content) ?: return
    if (hasReactRenderedContent(content)) {
      clearLaunchBackground()
      return
    }
    val listener = ViewTreeObserver.OnGlobalLayoutListener {
      if (!splashCleared && hasReactRenderedContent(content)) {
        clearLaunchBackground()
        removeSplashClearListener()
      }
    }
    splashLayoutListener = listener
    content.viewTreeObserver.addOnGlobalLayoutListener(listener)
  }

  private fun removeSplashClearListener() {
    val listener = splashLayoutListener ?: return
    val content = findViewById<ViewGroup>(android.R.id.content)
    if (content?.viewTreeObserver?.isAlive == true) {
      content.viewTreeObserver.removeOnGlobalLayoutListener(listener)
    }
    splashLayoutListener = null
  }

  private fun hasReactRenderedContent(content: ViewGroup): Boolean {
    for (i in 0 until content.childCount) {
      val rootView = content.getChildAt(i) as? ViewGroup ?: continue
      if (rootView.childCount > 0) return true
    }
    return false
  }

  private fun clearLaunchBackground() {
    if (splashCleared) return
    splashCleared = true
    val attrs = obtainStyledAttributes(R.style.AppTheme, intArrayOf(android.R.attr.colorBackground))
    val backgroundColor = try {
      attrs.getColor(0, Color.WHITE)
    } finally {
      attrs.recycle()
    }
    window.setBackgroundDrawable(ColorDrawable(backgroundColor))
  }


  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
