import { useLayoutEffect, useRef } from 'react';
import {
  CapsuleCollider,
  RigidBody,
  type RapierCollider,
  type RapierRigidBody,
} from '@react-three/rapier';
import type { Group } from 'three';
import { usePortfolio } from '../store/usePortfolioStore';
import { playerRuntime } from '../store/useGameStore';
import { Avatar } from './Avatar';
import { FollowCamera } from './FollowCamera';
import { PLAYER, PLAYER_FOOT_OFFSET, useCharacterController } from './useCharacterController';

/** The player: physics capsule + avatar (GLB from profile.avatarModel, or capsule placeholder). */
export function Player() {
  const { world, theme, profile } = usePortfolio();
  const body = useRef<RapierRigidBody>(null);
  const collider = useRef<RapierCollider>(null);
  const visual = useRef<Group>(null);

  useLayoutEffect(() => {
    playerRuntime.yaw = world.spawnRotationY;
    playerRuntime.cameraYaw = world.spawnRotationY;
    playerRuntime.position = [...world.spawnPoint];
  }, [world]);

  useCharacterController({ body, collider, visual });

  const [sx, sy, sz] = world.spawnPoint;

  return (
    <>
      <RigidBody
        ref={body}
        type="kinematicPosition"
        colliders={false}
        position={[sx, sy + PLAYER_FOOT_OFFSET + 0.1, sz]}
        enabledRotations={[false, false, false]}
        name="player"
      >
        <CapsuleCollider ref={collider} args={[PLAYER.halfHeight, PLAYER.radius]} />
        <group ref={visual} position={[0, -PLAYER_FOOT_OFFSET, 0]}>
          <Avatar
            url={profile.avatarModel}
            color={theme.primary}
            accent={theme.secondary}
            walkSpeed={PLAYER.walkSpeed}
            runSpeed={PLAYER.runSpeed}
            radius={PLAYER.radius}
            halfHeight={PLAYER.halfHeight}
          />
        </group>
      </RigidBody>
      <FollowCamera playerCollider={collider} />
    </>
  );
}
