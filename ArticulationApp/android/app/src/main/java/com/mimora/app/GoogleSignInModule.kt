package com.mimora.app

import androidx.core.content.ContextCompat
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CredentialManagerCallback
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetCredentialResponse
import androidx.credentials.exceptions.ClearCredentialException
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException
import androidx.credentials.exceptions.NoCredentialException
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential

/** Google's own account window. It gives back a token that Firebase checks. */
class GoogleSignInModule(private val context: ReactApplicationContext) : NativeGoogleSignInSpec(context) {

  override fun getName() = NAME

  override fun signIn(webClientId: String, promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) {
      promise.reject("failed", "The app is not open")
      return
    }
    val option = GetSignInWithGoogleOption.Builder(webClientId).build()
    val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
    CredentialManager.create(activity).getCredentialAsync(
        activity,
        request,
        null,
        ContextCompat.getMainExecutor(activity),
        object : CredentialManagerCallback<GetCredentialResponse, GetCredentialException> {
          override fun onResult(result: GetCredentialResponse) {
            val credential = result.credential
            if (credential is CustomCredential && credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
              try {
                promise.resolve(GoogleIdTokenCredential.createFrom(credential.data).idToken)
              } catch (e: Exception) {
                promise.reject("failed", e)
              }
            } else {
              promise.reject("failed", "Unexpected kind of account")
            }
          }

          override fun onError(e: GetCredentialException) {
            val code =
                when (e) {
                  is GetCredentialCancellationException -> "cancelled"
                  is NoCredentialException, is GetCredentialProviderConfigurationException -> "unavailable"
                  else -> "failed"
                }
            promise.reject(code, "${e.type}: ${e.message}", e)
          }
        },
    )
  }

  override fun signOut(promise: Promise) {
    CredentialManager.create(context).clearCredentialStateAsync(
        ClearCredentialStateRequest(),
        null,
        ContextCompat.getMainExecutor(context),
        object : CredentialManagerCallback<Void?, ClearCredentialException> {
          override fun onResult(result: Void?) = promise.resolve(null)

          override fun onError(e: ClearCredentialException) = promise.reject("failed", e)
        },
    )
  }

  companion object {
    const val NAME = "GoogleSignIn"
  }
}

class GoogleSignInPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == GoogleSignInModule.NAME) GoogleSignInModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(GoogleSignInModule.NAME to ReactModuleInfo(GoogleSignInModule.NAME, GoogleSignInModule.NAME, false, false, false, true))
  }
}
