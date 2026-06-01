/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { BadRequestException, Injectable, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AccessToken } from './types/access_token';
import { RegisterRequestDto } from './dto/register_request.dto';
import { lastValueFrom, Observable } from 'rxjs';
import { LoginDto } from './dto/login.dto';
import { ClientGrpc } from '@nestjs/microservices';
import * as fs from 'fs';

interface UserResponse {
  id: string;
  user_name: string;
  email: string;
  age: number;
  password: string;
}

interface UserService {
  findUserByEmail(request: { email: string }): Observable<any>;
  createUser(request: RegisterRequestDto): Observable<any>;
}

@Injectable()
export class AuthService {
  private userService: UserService;
  constructor(
    @Inject('USER_PACKAGE') private client: ClientGrpc,
    private jwtService: JwtService,
  ) {}

  onModuleInit() {
    this.userService = this.client.getService<UserService>('UserService');
    console.log('[userService] methods:', Object.keys(this.userService));
  }

  async validateUser(loginDto: LoginDto): Promise<any> {
    const user = await lastValueFrom(
      this.userService.findUserByEmail({ email: loginDto.email }),
    );
    if (!user) {
      throw new BadRequestException('User not found');
    }
    const isMatch: boolean = bcrypt.compareSync(
      loginDto.password,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access
      user.password,
    );
    if (!isMatch) {
      throw new BadRequestException('Password does not match');
    }
    return user;
  }

  validateToken(data: { token: string }) {
    try {
      const payload: UserResponse = this.jwtService.verify(data.token);
      console.log(payload);
      return {
        valid: true,
        userId: payload.id,
        email: payload.email,
        age: payload.age,
      };
    } catch (err) {
      console.log(err);
      return {
        valid: false,
        userId: '',
        email: '',
        age: '',
      };
    }
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async login(user: RegisterRequestDto): Promise<AccessToken> {
    const payload = { email: user.email, id: user.id, age: user.age };
    console.log(payload);
    return { access_token: this.jwtService.sign(payload) };
  }

  async register(user: RegisterRequestDto): Promise<AccessToken> {
    const existingUser = await lastValueFrom(
      this.userService.findUserByEmail({ email: user.email }),
    );
    console.log(existingUser);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    if (existingUser.email === '') {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      const newUser = { ...user, password: hashedPassword };
      await lastValueFrom(this.userService.createUser(newUser));

      console.log('User created successfully');
      fs.appendFileSync('user.txt', JSON.stringify(user, null, 2));
      return this.login(newUser);
    } else {
      throw new BadRequestException('User already exists');
    }
  }

  async findUser(request: { email: string }): Promise<any> {
    const user = await lastValueFrom(this.userService.findUserByEmail(request));
    return user;
  }

  async createUser(request: RegisterRequestDto): Promise<any> {
    return await lastValueFrom(this.userService.createUser(request));
  }
}
