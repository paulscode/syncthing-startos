import { sdk } from '../sdk'
import { deviceInfo } from './deviceInfo'
import { setGuiPassword } from './setGuiPassword'

export const actions = sdk.Actions.of()
  .addAction(deviceInfo)
  .addAction(setGuiPassword)
